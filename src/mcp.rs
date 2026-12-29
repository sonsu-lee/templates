//! `templates mcp` lets an AI app list the templates and create a project, over stdio.

use std::env;
use std::path::PathBuf;

use anyhow::Result;
use rmcp::handler::server::wrapper::Parameters;
use rmcp::schemars::JsonSchema;
use rmcp::{ServerHandler, ServiceExt, tool, tool_handler, tool_router};
use serde::Deserialize;

use crate::template;

struct Server;

#[derive(Deserialize, JsonSchema)]
#[schemars(crate = "rmcp::schemars")]
struct Project {
    /// Folder to create, inside a folder that exists. An absolute path, or one that starts with
    /// `~/`. Its name becomes the project name: lowercase letters, digits, and hyphens
    destination: PathBuf,
    /// Template to copy. `list_templates` describes them
    #[schemars(extend("enum" = template::names()))]
    template: String,
}

#[tool_router]
impl Server {
    /// Describe the templates to choose from
    #[tool(annotations(read_only_hint = true, open_world_hint = false))]
    fn list_templates() -> String {
        template::list()
    }

    /// Create a project from a template in a new folder. The result has the commands that install
    /// the packages and start the app. Run them, or show them to the user
    #[tool(annotations(destructive_hint = false, open_world_hint = false))]
    fn create_project(
        Parameters(Project {
            destination,
            template,
        }): Parameters<Project>,
    ) -> Result<String, String> {
        // An app without a shell cannot find out where `~` is.
        let destination = match (destination.strip_prefix("~"), env::home_dir()) {
            (Ok(rest), Some(home)) => home.join(rest),
            _ => destination,
        };
        // The app chooses the folder this server runs in, and the user does not see which one it is.
        if !destination.is_absolute() {
            return Err(format!("{} is not an absolute path", destination.display()));
        }
        if !template::names().contains(&template.as_str()) {
            return Err(format!("there is no template `{template}`"));
        }
        // `pnpm install` can take longer than an app waits, and it writes to stdout, which carries
        // the messages to the app.
        let no_install = true;
        crate::create(&destination, &template, no_install).map_err(|error| format!("{error:#}"))
    }
}

#[allow(clippy::unused_async_trait_impl)] // The macro writes the functions.
#[tool_handler(name = "templates")]
impl ServerHandler for Server {}

/// Answers the app until it closes the connection.
pub fn serve() -> Result<()> {
    let runtime = tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()?;
    runtime.block_on(async {
        Server
            .serve(rmcp::transport::stdio())
            .await?
            .waiting()
            .await?;
        Ok(())
    })
}
