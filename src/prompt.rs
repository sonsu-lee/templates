//! Asks for what `templates create` was not told. Without a terminal, nobody can answer.

use std::io::{self, IsTerminal};
use std::path::{Path, PathBuf};

use anyhow::{Result, bail};
use inquire::validator::Validation;
use inquire::{Select, Text};

use crate::{project, template};

pub fn destination() -> Result<PathBuf> {
    if !io::stdin().is_terminal() {
        bail!("Name the folder to create, such as `my-app`");
    }
    let folder = Text::new("Folder to create:")
        .with_validator(|folder: &str| {
            Ok(match project::name(Path::new(folder)) {
                Ok(_) => Validation::Valid,
                Err(error) => Validation::Invalid(error.into()),
            })
        })
        .prompt()?;
    Ok(folder.into())
}

pub fn template() -> Result<String> {
    if !io::stdin().is_terminal() {
        return Ok(template::DEFAULT.into());
    }
    let names = template::names();
    let default = names.iter().position(|name| *name == template::DEFAULT);
    let chosen = Select::new("Template:", template::choices())
        .with_starting_cursor(default.expect("the default is a template"))
        .raw_prompt()?;
    Ok(names[chosen.index].into())
}
