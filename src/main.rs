//! `templates create <folder>` copies a project from `templates/` and makes it ready to run.
//! `templates list` helps to choose one. `templates mcp` offers both to AI apps.

mod mcp;
mod project;
mod prompt;
mod template;

use std::path::{Path, PathBuf};

use anyhow::{Result, bail};
use clap::builder::PossibleValuesParser;
use clap::{Parser, Subcommand};

#[derive(Parser)]
#[command(version, about)]
struct Cli {
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    /// Create a project in a new folder
    Create {
        /// Folder to create. Its name becomes the project name
        destination: Option<PathBuf>,
        /// Template to copy. `templates list` describes them
        #[arg(long, value_parser = PossibleValuesParser::new(template::names()))]
        template: Option<String>,
        /// Skip `pnpm install`
        #[arg(long)]
        no_install: bool,
    },
    /// Describe the templates to choose from
    List,
    /// Start an MCP server over stdio, for AI apps
    Mcp,
}

fn main() -> Result<()> {
    match Cli::parse().command {
        Command::Create {
            destination,
            template,
            no_install,
        } => {
            // Nobody should answer a question first and then learn that something else is wrong.
            project::check_tools(!no_install)?;
            let destination = destination.map_or_else(prompt::destination, Ok)?;
            project::check_destination(&destination)?;
            let template = template.map_or_else(prompt::template, Ok)?;
            println!("\n{}", create(&destination, &template, no_install)?);
        }
        Command::List => println!("{}", template::list()),
        Command::Mcp => mcp::serve()?,
    }
    Ok(())
}

/// Creates a project and returns the message that says how to start it.
fn create(destination: &Path, template: &str, no_install: bool) -> Result<String> {
    let name = project::name(destination)?;
    project::check_tools(!no_install)?;
    project::write(destination, &template::files(template, &name))?;
    // `pnpm install` also installs the Git hooks, so the repository comes first.
    project::init_git(destination)?;
    if !no_install && let Err(error) = project::install(destination) {
        // The folder exists now, so running this command again would not help.
        bail!(
            "{error:#}. Fix the problem, then run:\n\n{}",
            how_to_start(destination, template, true)
        );
    }
    Ok(format!(
        "Created {} from {template}.\n\n{}",
        destination.display(),
        how_to_start(destination, template, no_install)
    ))
}

fn how_to_start(destination: &Path, template: &str, needs_install: bool) -> String {
    let has_database = template::has_database(template);
    let steps = next_steps(destination, needs_install, has_database).join("\n  ");
    let mut message = format!("  {steps}");
    if has_database && !project::is_installed("docker") {
        // An app can start the server with a short `PATH`, so Docker may be installed after all.
        message.push_str("\n\n`pnpm db:up` needs Docker, which was not found. If it is not installed, get it from https://docs.docker.com/get-docker/");
    }
    message
}

fn next_steps(destination: &Path, needs_install: bool, has_database: bool) -> Vec<String> {
    let folder = destination.to_string_lossy();
    let folder = shlex::try_quote(&folder).expect("a path has no NUL");
    let mut steps = vec![format!("cd {folder}")];
    if needs_install {
        steps.push("pnpm install".into());
    }
    if has_database {
        steps.extend(["pnpm db:up".into(), "pnpm db:migrate".into()]);
    }
    steps.push("pnpm dev".into());
    steps
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_next_steps_include_only_what_is_left_to_do() {
        let shop = Path::new("shop");

        assert_eq!(next_steps(shop, false, false), ["cd shop", "pnpm dev"]);
        assert_eq!(
            next_steps(shop, true, true),
            [
                "cd shop",
                "pnpm install",
                "pnpm db:up",
                "pnpm db:migrate",
                "pnpm dev"
            ]
        );
    }
}
