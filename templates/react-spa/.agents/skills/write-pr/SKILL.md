---
name: write-pr
description: Draft or revise a pull request title and description from the actual git diff, with Conventional Commit titles, before-and-after evidence, and verified check results. Use when naming, opening, or updating a PR. Not for issues or reviewing others' PRs.
---

# Write a pull request

Base the title and description on the final diff against the PR's base branch (`git diff <base>...HEAD`). For a stacked PR, compare against its parent branch so the text describes only this PR.

Follow any `.github/pull_request_template.md` or repository PR policy before this guide. Return a draft first; run `gh pr create` or `gh pr edit` only on explicit request.

## PR title

- Use Conventional Commits: `<type>(<scope>): <subject>` or `<type>: <subject>`, at most 72 characters. Match `commitlint.config.js` if the repository has one.
- Choose a type from `feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `chore`, `build`, `ci`, `style`, `revert`; append `!` before `:` only for breaking changes.
- Use the narrowest public or domain scope that describes the change (for example, `fix(notes): ...`, `feat(auth): ...`) instead of raw internal filenames; supporting tests or small helpers do not widen the scope.
- Inspect recent `git log` subjects on `main` for affected paths to match conventions; follow this guide and `commitlint` over inconsistent history.
- Return only the title on title-only requests without committing, pushing, or editing remote PRs.

## PR description

Choose the body layout by change type:

| Change type | Body structure |
| --- | --- |
| Trivial edit (typo, single-line config) | One short paragraph; omit headings |
| Behavior, UI, API, or output change | Summary (1–3 sentences) + Example (Before/After) + Verification |
| Refactor or internal optimization (unchanged behavior) | Summary (1–3 sentences) + Invariant & equivalence check (plus benchmarks for perf) + Verification; omit Example |

- Lead with the problem and purpose in 1–3 sentences: what is broken or needed, and why this change solves it. Link existing related issues once (`Closes #123`).

### Example format (behavior changes only)

Capture real outputs by running the affected command, test, or flow on both commits instead of writing them by hand, and explain the difference briefly afterward. For runtime bugs, make the input trigger the bug so the failing vs passing output or error is visible.

Every behavior change needs observed before and after results. If the example cannot be made self-contained (for example, it needs a database or a login), give the local steps to reproduce it and the results you saw on both commits.

```markdown
### Example

Input / steps:

<!-- minimal self-contained input, request, or user action -->

Before:

<!-- actual output, response, or behavior on the base branch -->

After:

<!-- actual output, response, or behavior with this change -->
```

### Verification

- Report only commands actually run against the current diff (such as `pnpm check`, `pnpm build`, migration or manual flow checks) and their observed results; leave unrun checks unchecked and clearly marked.
- Verify each PR in a stack independently against its parent; a green stack tip does not prove intermediate PRs pass.
- Review and verify every generated line and test before submitting; include accurate AI disclosure when repository policy requires it without guessing unknown model details.

## Cut pass and rework

- Strip diff narration, chronological work logs ("first tried X, then switched to Y"), and filler adjectives ("clean", "robust").
- Confirm every file path and symbol named in the body exists in `git diff --name-status <base>...HEAD` and scrub secrets from logs.
- Rewrite the description for the current diff after review edits or a rebase instead of appending update logs.
