//! Talks to `templates mcp` the way an AI app does.

use std::ffi::OsStr;
use std::io::{BufRead, BufReader, Lines, Write};
use std::os::unix::fs::symlink;
use std::path::Path;
use std::process::{Child, ChildStdin, ChildStdout, Command, Stdio};
use std::{env, fs};

use serde_json::{Value, json};

struct App {
    server: Child,
    stdin: ChildStdin,
    stdout: Lines<BufReader<ChildStdout>>,
}

impl App {
    fn connect(home: &Path) -> Self {
        Self::connect_with_path(home, &env::var_os("PATH").unwrap())
    }

    fn connect_with_path(home: &Path, path: &OsStr) -> Self {
        let mut server = Command::new(env!("CARGO_BIN_EXE_templates"))
            .arg("mcp")
            .env("HOME", home)
            .env("PATH", path)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .spawn()
            .unwrap();
        let stdin = server.stdin.take().unwrap();
        let stdout = BufReader::new(server.stdout.take().unwrap()).lines();
        let mut app = Self {
            server,
            stdin,
            stdout,
        };
        app.request(
            "initialize",
            &json!({
                "protocolVersion": "2025-06-18",
                "capabilities": {},
                "clientInfo": { "name": "test", "version": "1" },
            }),
        );
        app.send(&json!({ "jsonrpc": "2.0", "method": "notifications/initialized" }));
        app
    }

    fn send(&mut self, message: &Value) {
        writeln!(self.stdin, "{message}").unwrap();
    }

    /// The next line has to be the answer, so anything else on stdout fails here.
    fn request(&mut self, method: &str, params: &Value) -> Value {
        self.send(&json!({ "jsonrpc": "2.0", "id": 1, "method": method, "params": params }));
        let line = self.stdout.next().unwrap().unwrap();
        let mut answer: Value = serde_json::from_str(&line).expect(&line);
        assert_eq!(answer["id"], 1, "{line}");
        answer["result"].take()
    }

    /// Returns the text of the result and whether it is an error.
    fn call(&mut self, tool: &str, arguments: &Value) -> (String, bool) {
        let result = self.request(
            "tools/call",
            &json!({ "name": tool, "arguments": arguments }),
        );
        let text = result["content"][0]["text"].as_str().expect("a text");
        (text.to_owned(), result["isError"] == true)
    }

    fn create(&mut self, destination: &Path, template: &str) -> (String, bool) {
        self.call(
            "create_project",
            &json!({ "destination": destination, "template": template }),
        )
    }

    /// Closes the connection. The server has to stop without another message.
    fn close(mut self) {
        drop(self.stdin);
        assert!(self.stdout.next().is_none());
        assert!(self.server.wait().unwrap().success());
    }
}

#[test]
fn an_app_chooses_a_template_and_creates_a_project() {
    let dir = tempfile::tempdir().unwrap();
    let home = dir.path().join("a home");
    fs::create_dir(&home).unwrap();
    let project = home.join("my-blog");
    let mut app = App::connect(&home);

    let (templates, _) = app.call("list_templates", &json!({}));
    assert!(templates.contains("astro-static"), "{templates}");

    let (message, is_error) = app.create(Path::new("~/my-blog"), "astro-static");
    assert!(!is_error, "{message}");
    let path = project.display();
    assert_eq!(
        message,
        format!("Created {path} from astro-static.\n\n  cd '{path}'\n  pnpm install\n  pnpm dev")
    );
    let package = fs::read_to_string(project.join("package.json")).unwrap();
    assert!(package.contains(r#""name": "my-blog""#), "{package}");
    assert!(project.join(".git").is_dir());

    app.close();
}

#[test]
fn the_output_of_git_does_not_reach_the_app() {
    let dir = tempfile::tempdir().unwrap();
    let git = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/tools/prints");
    symlink(git, dir.path().join("git")).unwrap();
    let mut app = App::connect_with_path(dir.path(), dir.path().as_os_str());

    let (message, is_error) = app.create(&dir.path().join("shop"), "astro-static");
    assert!(!is_error, "{message}");

    app.close();
}

#[test]
fn a_project_that_breaks_a_rule_is_refused() {
    let dir = tempfile::tempdir().unwrap();
    fs::create_dir(dir.path().join("taken")).unwrap();
    fs::write(dir.path().join("taken/keep.txt"), "mine").unwrap();
    let mut app = App::connect(dir.path());

    for (destination, template, reason) in [
        (dir.path().join("taken"), "next-ssr", "exists"),
        (dir.path().join("My-App"), "next-ssr", "project name"),
        (dir.path().join("shop"), "vue", "no template"),
        ("shop".into(), "next-ssr", "absolute path"),
    ] {
        let (message, is_error) = app.create(&destination, template);
        assert!(is_error && message.contains(reason), "{message}");
    }

    // Only the folder that was there before, unchanged.
    let entries = |path: &Path| fs::read_dir(path).unwrap().count();
    assert_eq!(entries(dir.path()), 1);
    assert_eq!(entries(&dir.path().join("taken")), 1);
    app.close();
}
