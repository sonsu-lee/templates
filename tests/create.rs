//! Runs the CLI with only some of the tools installed.

use std::fs;
use std::os::unix::fs::symlink;
use std::path::Path;
use std::process::{Command, Output, Stdio};

use tempfile::TempDir;

/// An empty folder to work in. Its `bin/` is the whole `PATH` of the CLI.
fn workspace(tools: &[&str]) -> TempDir {
    let dir = tempfile::tempdir().unwrap();
    fs::create_dir(dir.path().join("bin")).unwrap();
    for tool in tools {
        add_tool(dir.path(), tool, "works");
    }
    dir
}

/// Adds `tool` as a link to a script in `tests/tools/`. `works` adds each call to the file `calls` in
/// the folder where it runs.
fn add_tool(workspace: &Path, tool: &str, script: &str) {
    let scripts = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/tools");
    symlink(scripts.join(script), workspace.join("bin").join(tool)).unwrap();
}

fn create(workspace: &Path, args: &[&str]) -> Output {
    templates(workspace, &[&["create", "shop"], args].concat())
}

/// Runs the CLI without a terminal, so it cannot ask anything.
fn templates(workspace: &Path, args: &[&str]) -> Output {
    Command::new(env!("CARGO_BIN_EXE_templates"))
        .args(args)
        .stdin(Stdio::null())
        .current_dir(workspace)
        .env("PATH", workspace.join("bin"))
        .output()
        .unwrap()
}

fn assert_stopped(workspace: &Path, output: &Output, message: &str) {
    let stderr = String::from_utf8_lossy(&output.stderr);
    assert!(!output.status.success());
    assert!(stderr.contains(message), "{stderr}");
    assert!(!workspace.join("shop").exists());
}

#[test]
fn the_same_command_works_once_pnpm_is_installed() {
    let dir = workspace(&["git"]);

    let output = create(dir.path(), &[]);
    assert_stopped(
        dir.path(),
        &output,
        "pnpm is not installed. Install it from https://pnpm.io/installation",
    );

    add_tool(dir.path(), "pnpm", "works");
    assert!(create(dir.path(), &[]).status.success());
    assert!(dir.path().join("shop/package.json").exists());
}

#[test]
fn a_missing_git_stops_the_command() {
    let dir = workspace(&["pnpm"]);

    let output = create(dir.path(), &["--no-install"]);
    assert_stopped(
        dir.path(),
        &output,
        "git is not installed. Install it from https://git-scm.com/downloads",
    );
}

#[test]
fn the_git_placeholder_of_macos_does_not_count_as_git() {
    let dir = workspace(&["pnpm"]);
    add_tool(dir.path(), "git", "fails");

    let output = create(dir.path(), &[]);
    assert_stopped(dir.path(), &output, "git is not installed");
}

#[test]
fn the_setup_runs_in_the_new_folder() {
    let dir = workspace(&["git", "pnpm"]);

    assert!(create(dir.path(), &[]).status.success());

    let calls = fs::read_to_string(dir.path().join("shop/calls")).unwrap();
    assert_eq!(
        calls,
        "git init --quiet --initial-branch=main\npnpm install --frozen-lockfile\n"
    );
}

#[test]
fn a_failed_install_is_reported_with_the_commands_that_are_left() {
    let dir = workspace(&["git"]);
    add_tool(dir.path(), "pnpm", "fails");

    let output = create(dir.path(), &[]);

    let stderr = String::from_utf8_lossy(&output.stderr);
    assert!(!output.status.success());
    assert!(
        stderr.contains("shop was created, but `pnpm install --frozen-lockfile` failed there"),
        "{stderr}"
    );
    assert!(
        stderr
            .contains("\n  cd shop\n  pnpm install\n  pnpm db:up\n  pnpm db:migrate\n  pnpm dev\n"),
        "{stderr}"
    );
}

#[test]
fn pnpm_is_not_needed_without_the_install() {
    let dir = workspace(&["git"]);

    assert!(create(dir.path(), &["--no-install"]).status.success());
}

#[test]
fn without_a_terminal_the_folder_is_required_and_the_template_is_the_default() {
    let dir = workspace(&["git", "pnpm"]);

    let output = templates(dir.path(), &["create"]);
    assert_stopped(dir.path(), &output, "Name the folder to create");

    let output = create(dir.path(), &[]);
    let stdout = String::from_utf8_lossy(&output.stdout);
    assert!(stdout.contains("Created shop from next-ssr"), "{stdout}");
}

#[test]
fn only_a_project_with_a_database_asks_for_docker() {
    for (template, tools, asks) in [
        ("next-ssr", &["git", "pnpm"][..], true),
        ("next-ssr", &["git", "pnpm", "docker"], false),
        ("astro-static", &["git", "pnpm"], false),
    ] {
        let dir = workspace(tools);

        let output = create(dir.path(), &["--template", template]);

        let stdout = String::from_utf8_lossy(&output.stdout);
        assert!(output.status.success());
        assert_eq!(
            stdout.contains("`pnpm db:up` needs Docker"),
            asks,
            "{template} with {tools:?}: {stdout}"
        );
    }
}
