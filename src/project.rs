//! Writes a project to disk and makes it ready to run.

use std::path::{Path, PathBuf};
use std::process::Command;
use std::{env, fs, io};

use anyhow::{Context, Result, bail};

/// The project name is the folder name. It also names the package and the database, so only simple
/// names are allowed.
pub fn name(destination: &Path) -> Result<String> {
    let name = destination
        .file_name()
        .and_then(|name| name.to_str())
        .unwrap_or_default();
    let is_valid = name.starts_with(|c: char| c.is_ascii_lowercase())
        && !name.ends_with('-')
        && name
            .chars()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-');
    if !is_valid {
        bail!(
            "`{name}` cannot be a project name. Use lowercase letters, digits, and hyphens, starting with a letter and ending with a letter or digit"
        );
    }
    Ok(name.to_owned())
}

/// Fails when a project cannot be created there.
pub fn check_destination(destination: &Path) -> Result<()> {
    name(destination)?;
    if destination.exists() {
        bail!("`{}` already exists", destination.display());
    }
    // The parent of a plain `shop` is an empty path.
    if let Some(parent) = destination.parent()
        && !parent.as_os_str().is_empty()
        && !parent.is_dir()
    {
        bail!("the folder `{}` does not exist", parent.display());
    }
    Ok(())
}

/// Replaces a leading `~`, which only a shell does by itself.
pub fn expand_home(path: PathBuf) -> PathBuf {
    match (path.strip_prefix("~"), env::home_dir()) {
        (Ok(rest), Some(home)) => home.join(rest),
        _ => path,
    }
}

/// Fails when a tool that `prepare` runs is missing.
pub fn check_tools(install: bool) -> Result<()> {
    let mut tools = vec![("git", "https://git-scm.com/downloads")];
    if install {
        tools.push(("pnpm", "https://pnpm.io/installation"));
    }
    for (tool, url) in tools {
        if !is_installed(tool) {
            bail!("{tool} is not installed. Install it from {url}, then run this command again");
        }
    }
    Ok(())
}

pub fn is_installed(tool: &str) -> bool {
    // macOS has a `git` that only asks to install the real one, so it has to run. The others are not
    // run, because `pnpm --version` fails in a folder that uses another package manager.
    if tool == "git" {
        return Command::new(tool)
            .arg("--version")
            .output()
            .is_ok_and(|output| output.status.success());
    }
    env::var_os("PATH")
        .is_some_and(|path| env::split_paths(&path).any(|dir| dir.join(tool).is_file()))
}

/// Creates `destination` with the files. An existing folder is never touched, and a failed write
/// leaves nothing behind.
pub fn write(destination: &Path, files: &[(&str, Vec<u8>)]) -> Result<()> {
    fs::create_dir(destination)
        .with_context(|| format!("could not create {}", destination.display()))?;
    let result = write_files(destination, files);
    if result.is_err() {
        // The write error is the one to report, even if the cleanup fails too.
        let _ = fs::remove_dir_all(destination);
    }
    result
}

fn write_files(destination: &Path, files: &[(&str, Vec<u8>)]) -> Result<()> {
    for (path, bytes) in files {
        let path = destination.join(path);
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent)?;
        }
        fs::write(&path, bytes).with_context(|| format!("could not write {}", path.display()))?;
    }
    Ok(())
}

/// Runs the setup commands. `pnpm install` also installs the Git hooks, so the repository comes first.
pub fn prepare(destination: &Path, install: bool) -> Result<()> {
    run(
        destination,
        "git",
        &["init", "--quiet", "--initial-branch=main"],
    )?;
    if install {
        run(destination, "pnpm", &["install", "--frozen-lockfile"])?;
    }
    Ok(())
}

fn run(directory: &Path, program: &str, args: &[&str]) -> Result<()> {
    let command = format!("{program} {}", args.join(" "));
    let failure = || {
        let project = directory.display();
        format!("{project} was created, but `{command}` failed there")
    };
    let status = Command::new(program)
        .args(args)
        .current_dir(directory)
        // In `templates mcp`, stdout carries only the messages to the app.
        .stdout(io::stderr())
        .status()
        .with_context(failure)?;
    if !status.success() {
        bail!(failure());
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_simple_project_names_are_allowed() {
        assert_eq!(name(Path::new("../apps/my-shop2")).unwrap(), "my-shop2");
        for path in ["My-App", "2fast", "a_b", "shop-", "café", "..", "/"] {
            assert!(name(Path::new(path)).is_err(), "{path}");
        }
    }

    #[test]
    fn an_existing_folder_is_left_alone() {
        let dir = tempfile::tempdir().unwrap();
        fs::write(dir.path().join("keep.txt"), "mine").unwrap();

        assert!(write(dir.path(), &[("keep.txt", b"theirs".to_vec())]).is_err());

        let kept = fs::read_to_string(dir.path().join("keep.txt")).unwrap();
        assert_eq!(kept, "mine");
    }

    #[test]
    fn a_failed_write_leaves_nothing_behind() {
        let dir = tempfile::tempdir().unwrap();
        let project = dir.path().join("app");

        // `a` cannot be both a file and a folder.
        assert!(write(&project, &[("a", vec![]), ("a/b", vec![])]).is_err());

        assert!(!project.exists());
    }
}
