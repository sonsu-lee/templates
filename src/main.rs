//! `templates create <folder>` copies a project from `templates/` and makes it ready to run.
//! `templates list` helps to choose one. `templates mcp` offers both to AI apps.

mod mcp;
mod project;
mod template;

use std::path::{Path, PathBuf};

use anyhow::Result;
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
        destination: PathBuf,
        /// Template to copy. `templates list` describes them
        #[arg(long, default_value = template::DEFAULT, value_parser = PossibleValuesParser::new(template::names()))]
        template: String,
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
        } => println!("\n{}", create(&destination, &template, no_install)?),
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
    project::prepare(destination, !no_install)?;

    let has_database = template::has_database(template);
    let mut message = format!(
        "Created {} from {template}.\n\n  {}",
        destination.display(),
        next_steps(destination, no_install, has_database).join("\n  ")
    );
    if has_database && !project::is_installed("docker") {
        // An app can start the server with a short `PATH`, so Docker may be installed after all.
        message.push_str("\n\n`pnpm db:up` needs Docker, which was not found. If it is not installed, get it from https://docs.docker.com/get-docker/");
    }
    Ok(message)
}

fn next_steps(destination: &Path, no_install: bool, has_database: bool) -> Vec<String> {
    let folder = destination.to_string_lossy();
    let folder = shlex::try_quote(&folder).expect("a path has no NUL");
    let mut steps = vec![format!("cd {folder}")];
    if no_install {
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
    fn the_default_template_is_used_when_none_is_chosen() {
        let cli = Cli::try_parse_from(["templates", "create", "shop"]).unwrap();

        let Command::Create { template, .. } = cli.command else {
            panic!("`create` was not parsed as Create");
        };
        assert_eq!(template, template::DEFAULT);
        assert!(template::names().contains(&template.as_str()));
    }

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
