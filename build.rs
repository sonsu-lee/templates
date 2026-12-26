//! Embeds the templates in the binary as `FILES`, sorted by template and path.
//!
//! Every folder in `templates/` is a template. Only files that Git tracks are embedded: installed
//! packages, build output, and personal `.env` files stay out, and a new file is embedded once it
//! is added to Git.

use std::fmt::Write;
use std::path::Path;
use std::process::Command;
use std::{env, fs};

fn main() {
    let templates = Path::new(&env::var("CARGO_MANIFEST_DIR").unwrap()).join("templates");
    let index = git(
        &templates,
        &["rev-parse", "--path-format=absolute", "--git-path", "index"],
    );
    println!("cargo::rerun-if-changed={}", index.trim_end());

    let mut code = String::from("static FILES: &[(&str, &str, &[u8])] = &[\n");
    for name in git(&templates, &["ls-files", "-z"]).split_terminator('\0') {
        let (template, file) = name.split_once('/').expect("templates/ holds only folders");
        let path = templates.join(name);
        let path = path.to_str().unwrap();
        println!("cargo::rerun-if-changed={path}");
        writeln!(
            code,
            "    ({template:?}, {file:?}, include_bytes!({path:?})),"
        )
        .unwrap();
    }
    code.push_str("];\n");
    let out_dir = env::var("OUT_DIR").unwrap();
    fs::write(Path::new(&out_dir).join("files.rs"), code).unwrap();
}

fn git(directory: &Path, args: &[&str]) -> String {
    let output = Command::new("git")
        .args(args)
        .current_dir(directory)
        .output()
        .expect("git is needed to list the template files");
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    String::from_utf8(output.stdout).unwrap()
}
