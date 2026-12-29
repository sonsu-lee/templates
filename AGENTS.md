# AGENTS.md

## While you work

- When the same mistake happens a second time, suggest a test or a CI check that catches it. When neither can, suggest a rule for this file, or for the `AGENTS.md` or a skill of the templates if new projects need it too.

## Code Review Rules

- Write review comments in Korean (합니다체).
- Check changes in `templates/` against [Change a template](README.md#change-a-template), and new templates against [Add a template](README.md#add-a-template).
- Templates are copied into new projects, and existing projects never receive later changes. Do not ask for backward compatibility with earlier versions of a template. Compatibility rules in the skills are for the projects created from it.
- Review the `notes` example as production code, because new projects build on it. It has no sign-in or ownership on purpose. If a change adds user-specific data, check access control.
- `MAY_DIFFER` in `src/template.rs` allows files to differ in content, not to miss a requirement that templates share. Flag a pull request that changes such a requirement in one template and leaves another inconsistent, but not problems that were already there.
