//! `templates create <folder>` copies a project from `templates/` and makes it ready to run.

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
        /// Template to copy
        #[arg(long, default_value = template::DEFAULT, value_parser = PossibleValuesParser::new(template::names()))]
        template: String,
        /// Skip `pnpm install`
        #[arg(long)]
        no_install: bool,
    },
}

fn main() -> Result<()> {
    let Command::Create {
        destination,
        template,
        no_install,
    } = Cli::parse().command;

    let name = project::name(&destination)?;
    project::check_tools(!no_install)?;
    let files = template::files(&template, &name);
    project::write(&destination, &files)?;
    project::prepare(&destination, !no_install)?;

    // Only a template with a database has this file.
    let has_database = files.iter().any(|(path, _)| *path == "docker-compose.yml");
    let lacks_docker = has_database && !project::is_installed("docker");

    println!("\nCreated {} from {template}.\n", destination.display());
    for step in next_steps(&destination, no_install, has_database) {
        println!("  {step}");
    }
    if lacks_docker {
        println!(
            "\n`pnpm db:up` needs Docker, which is not installed. Install it from https://docs.docker.com/get-docker/"
        );
    }
    Ok(())
}

fn next_steps(destination: &Path, no_install: bool, has_database: bool) -> Vec<String> {
    let mut steps = vec![format!("cd {}", destination.display())];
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

        let Command::Create { template, .. } = cli.command;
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
