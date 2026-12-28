---
name: write-issue
description: Draft or refine a bug report, feature request, or task issue. Use when creating, rewriting, or structuring an issue ticket. Not for PR descriptions or code reviews.
---

# Write an issue

Use the repository's issue template if it has one. Otherwise use the formats below, and leave out any section that has nothing to say.

## Feature or task

Title: the work or its result, such as "Set up Renovate for the templates".

```markdown
<What happens now, who it affects, and why it matters. No heading.>

## Proposal

- <A result someone can check, with any constraint on it>

<Anything still undecided, as a question, with a recommendation if there is one.>

## Things to know before starting

**<A blocker or surprise, in one sentence.>** <Evidence, and a workaround if there is one.>

## Alternatives considered

<Only options that were really compared, and why they were not chosen.>
```

## Bug

Title: what goes wrong, such as "Circular imports are not reported". Name the package, rule, or template when only one is affected.

```markdown
<What breaks and who it affects. No heading.>

## Reproduction

<The smallest code or steps that show the problem, then the real output. Add versions when they matter.>

## Expected behavior

<What should happen instead.>

## Cause

<Only when confirmed in the code or by a test. Otherwise leave this section out.>
```

## Rules

- The first paragraph must make sense on its own.
- Describe results, not implementation steps.
- When shortening or rewriting, keep every constraint, or ask before removing it.
- Do not add an "Out of scope" section. If someone could easily do too much, say so in one line where it matters.
- Keep one problem per issue. Suggest a split when parts can ship separately.
- Get output by running the code, not by writing it by hand. Use only real versions and issue numbers, and say what is not confirmed.
- Remove tokens, personal data, and private paths.
- Link issues in other repositories by full URL.
- Create or edit the issue only when asked to. Otherwise, return a draft.
