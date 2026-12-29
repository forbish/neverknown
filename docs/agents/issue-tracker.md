# Issue tracker

Before creating private notes in a new clone, run `git rev-parse --git-path info/exclude` and add `/.scratch/` to the file it prints. Use an exact, root-relative exclusion for any private file outside that directory. Keep notes out of `tests/`.

Check that `git ls-files -- .scratch` prints nothing and `git check-ignore -v .scratch/probe` names the local exclude file. Repeat both checks for any other private path before using it. Ignore rules do not protect tracked files.

GitHub Issues is the tracker for this project. Check existing issues, linked PRs and assigned work before opening anything. Keep external PR intake separate from issue triage.

Describe the outcome, exclusions, observable acceptance examples, validation method and dependencies. Split larger work into independently testable changes. Link blockers explicitly. Attach a regression example to bug reports. Keep private diagnostics and undisclosed vulnerabilities out of public issues.

On handoff, record what was attempted, the exact revision, test evidence, remaining question and condition for retry. Link an existing fix instead of opening another one.
