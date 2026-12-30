//! Asks for what `templates create` was not told. Without a terminal, nobody can answer.

use std::io::{self, IsTerminal};
use std::path::PathBuf;

use anyhow::{Result, bail};
use inquire::validator::Validation;
use inquire::{Select, Text};

use crate::{project, template};

/// The questions go to stderr.
fn can_ask() -> bool {
    io::stdin().is_terminal() && io::stderr().is_terminal()
}

pub fn destination() -> Result<PathBuf> {
    if !can_ask() {
        bail!("Name the folder to create, such as `my-app`");
    }
    let folder = Text::new("Folder to create:")
        .with_validator(|folder: &str| {
            let folder = project::expand_home(folder.into());
            Ok(match project::check_destination(&folder) {
                Ok(()) => Validation::Valid,
                Err(error) => Validation::Invalid(error.into()),
            })
        })
        .prompt()?;
    Ok(project::expand_home(folder.into()))
}

pub fn template() -> Result<String> {
    if !can_ask() {
        return Ok(template::DEFAULT.into());
    }
    let names = template::names();
    let default = names.iter().position(|name| *name == template::DEFAULT);
    let chosen = Select::new("Template:", template::choices())
        .with_starting_cursor(default.expect("the default is a template"))
        .raw_prompt()?;
    Ok(names[chosen.index].into())
}
