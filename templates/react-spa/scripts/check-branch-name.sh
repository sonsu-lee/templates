#!/bin/sh
# Checks a branch name: sh scripts/check-branch-name.sh feat/note-search
# The push hook and CI run it. The names follow https://conventionalbranch.org. The Revert button of
# GitHub names its branch revert-<number>-<branch>.
types='feature|feat|bugfix|fix|hotfix|release|chore|ai|claude|codex|copilot|cursor'
pattern="^(main|($types)/[a-z0-9]+([.-][a-z0-9]+)*|revert-[0-9]+-.+)\$"

if ! printf '%s\n' "$1" | grep -Eq "$pattern"; then
  echo "'$1' is not a branch name of this project. Use <type>/<what it does>: feat/note-search" >&2
  echo "Types: $types" >&2
  exit 1
fi
