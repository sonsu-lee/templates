//! The projects in `templates/`, embedded by `build.rs`.

include!(concat!(env!("OUT_DIR"), "/files.rs"));

/// What you need to know to choose a template. The table in `README.md` says the same.
struct Template {
    /// The folder in `templates/`.
    name: &'static str,
    good_for: &'static str,
    /// Where the screens are drawn.
    screens: &'static str,
    /// What runs in production.
    production: &'static str,
}

const TEMPLATES: &[Template] = &[
    Template {
        name: "next-ssr",
        good_for: "Web apps where search engines or the first screen matter",
        screens: "On the server, for every request",
        production: "One Next.js server",
    },
    Template {
        name: "react-spa",
        good_for: "Web apps that people use after they sign in, such as internal tools",
        screens: "In the browser",
        production: "One Hono server",
    },
    Template {
        name: "astro-static",
        good_for: "Sites that people read, such as blogs, landing pages, and documentation",
        screens: "During the build",
        production: "Static files",
    },
];

/// The template to use when none is chosen: the setup used most often.
pub const DEFAULT: &str = "next-ssr";

/// The project name used in the templates.
const PLACEHOLDER: &str = "my-app";

/// The names to choose from.
pub fn names() -> Vec<&'static str> {
    TEMPLATES.iter().map(|template| template.name).collect()
}

/// One line for each name, in the same order.
pub fn choices() -> Vec<String> {
    TEMPLATES
        .iter()
        .map(|Template { name, good_for, .. }| format!("{name}: {good_for}"))
        .collect()
}

/// Describes every template, for people and coding agents that have to choose one.
pub fn list() -> String {
    let descriptions: Vec<_> = TEMPLATES.iter().map(describe).collect();
    descriptions.join("\n\n")
}

fn describe(template: &Template) -> String {
    let Template {
        name,
        good_for,
        screens,
        production,
    } = template;
    let mark = if *name == DEFAULT { " (default)" } else { "" };
    let database = database(name);
    format!(
        "{name}{mark}
  Good for:       {good_for}
  Screens drawn:  {screens}
  In production:  {production}
  Database:       {database}"
    )
}

/// Only a template with a database has a `docker-compose.yml`, which runs it during development.
pub fn has_database(template: &str) -> bool {
    FILES
        .iter()
        .any(|(owner, path, _)| *owner == template && *path == "docker-compose.yml")
}

fn database(template: &str) -> &'static str {
    if has_database(template) {
        "PostgreSQL, with Docker for development"
    } else {
        "None, and no Docker"
    }
}

/// The files of a template for a project: the path relative to its root, and the content.
pub fn files(template: &str, project_name: &str) -> Vec<(&'static str, Vec<u8>)> {
    let rename = |bytes: &[u8]| match str::from_utf8(bytes) {
        Ok(text) => text.replace(PLACEHOLDER, project_name).into_bytes(),
        Err(_) => bytes.to_vec(),
    };
    FILES
        .iter()
        .filter(|(owner, ..)| *owner == template)
        .map(|(_, path, bytes)| (*path, rename(bytes)))
        .collect()
}

#[cfg(test)]
mod tests {
    use std::collections::{BTreeMap, BTreeSet};
    use std::iter;

    use super::*;

    /// Files that templates share by path but not by content. They describe the project or depend
    /// on its framework.
    const MAY_DIFFER: &[&str] = &[
        ".agents/skills/.gitignore",
        ".agents/skills/add-feature/SKILL.md",
        ".agents/skills/page-patterns/SKILL.md",
        ".gitignore",
        "AGENTS.md",
        "README.md",
        "oxfmt.config.ts",
        "oxlint.config.ts",
        "package.json",
        "pnpm-lock.yaml",
        "pnpm-workspace.yaml",
        "src/queries/notes.ts",
        "src/queries/query-client.ts",
        "src/screens/home-screen.tsx",
        "src/server/config.ts",
        "src/server/oxlint.config.ts",
        "tsconfig.json",
    ];

    #[test]
    fn every_template_is_described() {
        let folders: BTreeSet<_> = FILES.iter().map(|(template, ..)| *template).collect();
        let described: BTreeSet<_> = names().into_iter().collect();
        assert_eq!(
            described, folders,
            "TEMPLATES must describe exactly the folders in templates/"
        );
    }

    #[test]
    fn the_readme_describes_the_templates_like_the_cli() {
        let rows: Vec<Vec<_>> = include_str!("../README.md")
            .lines()
            .filter(|line| line.contains("](templates/"))
            .map(|line| line.trim_matches('|').split('|').map(str::trim).collect())
            .collect();

        let list = list();
        let expected: Vec<Vec<_>> = list
            .split("\n\n")
            .map(|description| {
                let (title, fields) = description.split_once('\n').unwrap();
                let name = title.trim_end_matches(" (default)");
                let link = format!("[`{name}`](templates/{name})");
                let values = fields
                    .lines()
                    .map(|field| field.split_once(':').unwrap().1.trim().to_owned());
                iter::once(title.replace(name, &link))
                    .chain(values)
                    .collect()
            })
            .collect();
        assert_eq!(
            rows, expected,
            "the table in README.md differs from `templates list`"
        );
    }

    #[test]
    fn files_at_the_same_path_are_the_same_in_every_template() {
        let mut versions: BTreeMap<&str, BTreeSet<&[u8]>> = BTreeMap::new();
        for (_, path, bytes) in FILES {
            versions.entry(path).or_default().insert(bytes);
        }
        versions.retain(|_, contents| contents.len() > 1);
        let differing: BTreeSet<_> = versions.into_keys().collect();
        let allowed: BTreeSet<_> = MAY_DIFFER.iter().copied().collect();

        let drifted: Vec<_> = differing.difference(&allowed).collect();
        assert!(
            drifted.is_empty(),
            "{drifted:?} differ between templates. Make them the same or list them in MAY_DIFFER"
        );
        let outdated: Vec<_> = allowed.difference(&differing).collect();
        assert!(
            outdated.is_empty(),
            "{outdated:?} do not differ between templates. Remove them from MAY_DIFFER"
        );
    }

    /// Some agents skip a skill without a word when they cannot read its header or when its name is not
    /// the name of its folder. The format is described at <https://agentskills.io>.
    #[test]
    fn every_skill_has_a_header_that_agents_can_read() {
        let mut found = 0;
        for (template, path, bytes) in FILES {
            let folder = path
                .strip_prefix(".agents/skills/")
                .and_then(|path| path.strip_suffix("/SKILL.md"));
            let Some(folder) = folder else { continue };
            found += 1;

            let text = str::from_utf8(bytes).unwrap();
            let mut lines = text.lines();
            assert_eq!(lines.next(), Some("---"), "{template}/{path}");
            let name = lines.next().and_then(|line| line.strip_prefix("name: "));
            assert_eq!(name, Some(folder), "{template}/{path}");
            let valid_name = (1..=64).contains(&folder.len())
                && !folder.starts_with('-')
                && !folder.ends_with('-')
                && !folder.contains("--")
                && folder
                    .bytes()
                    .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-');
            assert!(
                valid_name,
                "{template}/{path} name must use 1-64 lowercase letters, digits, and single hyphens"
            );
            let description = lines
                .next()
                .and_then(|line| line.strip_prefix("description: "))
                .unwrap_or_default();
            assert!(
                (1..=1024).contains(&description.chars().count()) && !description.contains(": "),
                "{template}/{path} needs a one-line description of at most 1024 characters without `: `"
            );
            assert_eq!(lines.next(), Some("---"), "{template}/{path}");
        }
        assert!(found > 0);
    }

    #[test]
    fn every_skill_stays_concise_and_its_references_exist() {
        const MAX_SKILL_LINES: usize = 200;
        let tracked: BTreeSet<(&str, &str)> = FILES.iter().map(|(t, p, _)| (*t, *p)).collect();

        for (template, path, bytes) in FILES {
            let Some(folder) = path
                .strip_prefix(".agents/skills/")
                .and_then(|rest| rest.strip_suffix("/SKILL.md"))
            else {
                continue;
            };
            let text = str::from_utf8(bytes).unwrap();
            let line_count = text.lines().count();
            assert!(
                line_count <= MAX_SKILL_LINES,
                "{template}/{path} has {line_count} lines (limit {MAX_SKILL_LINES}). Move deep details into references/"
            );
            for segment in text.split("](references/").skip(1) {
                let target = segment
                    .split(')')
                    .next()
                    .unwrap_or_default()
                    .split('#')
                    .next()
                    .unwrap_or_default();
                let expected = format!(".agents/skills/{folder}/references/{target}");
                assert!(
                    tracked.contains(&(template, expected.as_str())),
                    "{template}/{path} links to missing reference `{expected}`"
                );
            }
        }
    }

    #[test]
    fn the_project_name_replaces_the_placeholder_everywhere() {
        for template in names() {
            let files = files(template, "shop");

            for (path, bytes) in &files {
                let text = String::from_utf8_lossy(bytes);
                assert!(
                    !text.contains(PLACEHOLDER),
                    "placeholder left in {template}/{path}"
                );
            }
            let (_, manifest) = files
                .iter()
                .find(|(path, _)| *path == "package.json")
                .unwrap();
            assert!(String::from_utf8_lossy(manifest).contains("\"name\": \"shop\""));
        }
    }

    #[test]
    fn dotfiles_and_the_lockfile_are_part_of_a_template() {
        for template in names() {
            let files = files(template, "shop");

            for path in [".github/workflows/ci.yml", ".gitignore", "pnpm-lock.yaml"] {
                assert!(
                    files.iter().any(|(name, _)| *name == path),
                    "{template}/{path} is missing"
                );
            }
        }
    }
}
