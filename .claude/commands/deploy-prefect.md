---
allowed-tools: Bash(prefect deploy:*)
description: Deploy the current Prefect flow to the configured Prefect environment
---

## Context
- Current branch: !`git branch --show-current`
- Prefect config: !`prefect config view`
- Unsaved changes: !`git status --short`

## Your task
Deploy the Prefect flow located at `$ARGUMENTS` (path to flow file).

**Steps:**
1. Ensure there are no uncommitted changes.
2. Run `prefect deploy` on the given flow file.
3. If a deployment already exists, update it; otherwise create a new one.
4. Confirm the deployment succeeded (exit code 0).
5. Describe the deployment name, ID, and next scheduled run.

