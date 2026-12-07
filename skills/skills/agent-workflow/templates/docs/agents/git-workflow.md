# Git workflow

Several sessions often work on this repo at once, each in its own worktree, while `main` keeps moving.

- **Main checkout**: stays on `main`. Create an integration branch with `git branch <name> main`, never `git switch -c`, so you don't move another session's checkout.
- **Implementer worktrees**: created by hand from the integration branch, `git worktree add -b <branch> .claude/worktrees/<branch> <integration-branch>`, then made runnable (dependencies, symlinks to gitignored env files). Not with the Agent tool's `isolation: "worktree"`: it doesn't branch from the integration branch.
- **Checks**: `<check-command>` before merging to `main`; a fast variant runs on every push (`.githooks/pre-push`, enabled with `git config core.hooksPath .githooks`).
- **Into `main`**: a merge commit, `git merge --no-ff <branch> -m "Merge <branch>: <what it does>"`. When `main` moved meanwhile, merge `main` into the branch first, run `<check-command>`, then merge the branch into `main`. Never rebase a branch that is shared or has been merged from.
- **Cleanup**: `git branch -d` checks against `main`, so it refuses branches merged only into the integration branch. Confirm with `git merge-base --is-ancestor <branch> <integration-branch>`, then `git branch -D`. Remove worktrees with `git worktree remove <path>`, never `--force`: a dirty worktree holds work.
- **Parallel tickets**: two tickets that change the same shared file (schemas, shared helpers, a hook, a config every feature touches) get a blocking edge, in either order, so they never run at once. List this repo's shared files here. The version bump and the changelog entry don't count; resolve them when merging.
- **Issues**: a ticket closes only after its branch is merged into `origin/main`, citing the merge commit, never when its branch is done or its checks pass; see `docs/agents/issue-tracker.md`.
