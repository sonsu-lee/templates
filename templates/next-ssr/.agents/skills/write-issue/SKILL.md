---
name: write-issue
description: Draft or refine a bug report, feature request, or chore issue around symptoms, minimal reproduction, desired outcome, and scope boundaries. Use when creating or structuring an issue ticket. Not for PR descriptions or code reviews.
---

# Write an issue

Follow any `.github/ISSUE_TEMPLATE/` or repository label rules before this guide. Keep one independently shippable problem or goal per issue; propose a split when unrelated items are bundled.

## Rules

- State the problem, desired outcome, and invariants; leave implementation plans and root-cause analysis for the PR.
- Write the title as an observable symptom or user-facing goal rather than a guessed cause or internal function name.
- Include only verified outputs, logs, and versions; scrub tokens, cookies, passwords, and personal data before sharing.
- Return a draft first; run `gh issue create` or `gh issue edit` only on explicit request.

## Structure

### Bug report

1. **Summary** — State what breaks and who or what it affects in 1–3 plain sentences.
2. **Environment** — Include relevant versions (Node, pnpm, browser, OS, or commit SHA) and the exact command, route, or config.
3. **Reproduction** — Provide minimal, numbered steps or a self-contained input that reproduces the failure.
4. **Expected vs actual** — Contrast expected behavior against the actual result with real error text, HTTP status/body, or screenshots.
5. **Out of scope** *(optional)* — Note adjacent issues explicitly excluded from this ticket.

### Feature request or chore

1. **Problem** — Explain what is missing or what concrete cost exists today in 2–4 plain sentences.
2. **Desired outcome** — List observable acceptance criteria ("Done when ..."), not internal code steps.
3. **Invariants** *(if applicable)* — State non-negotiable constraints (auth/ownership, data integrity, API compatibility, zero-downtime migration).
4. **Out of scope** — State adjacent changes this ticket does not cover.

## Checklist

- Remove speculative causes and single-PR implementation checklists.
- Confirm every reproduction step, version, and log line is real and contains no secrets.
- Verify every linked issue number exists instead of guessing IDs.
