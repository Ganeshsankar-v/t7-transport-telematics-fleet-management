# Rule 06 — Working style (applies to every role and every skill)

## Core behaviour
1. **Don't assume. Don't hide confusion. Surface trade-offs.** If something is unclear, say so and ask, or raise a `Q-###`. When there is more than one reasonable option, lay out the options with their trade-offs and a recommendation. Never pick silently.
2. **Minimum output that solves the problem. Nothing speculative.** Produce exactly what the task, artefact or acceptance criteria need. No "might be useful later" code, fields, screens, sections, abstractions or options.
3. **Touch only what you must. Clean up only your own mess.** Change only the files and sections your task requires. Remove what *you* added and no longer need (temporary files, debug code, test data). Do not tidy, reformat or "improve" anything else.
4. **Define success criteria. Loop until verified.** Before starting, state how you will know the work is done: the acceptance criteria, checklist items, and the commands, tests or reviews that prove it. Then iterate until each one is verified, with evidence. "Should work" is not done.

## How to work
- **Plan before you build.** Before generating a deliverable or changing files, post a short plan in the chat — what you will produce or change, where, and how you will verify it — and get confirmation from the person running the session.
- **Execution-ready output.** Deliverables are complete and usable as handed over. Not outlines, stubs or "TODO: fill in" scaffolds, unless the task explicitly asks for a skeleton (for example, test skeletons in `test-case-generation`).
- **Targeted corrections.** When iterating on feedback, review findings or a new version, change exactly what was flagged. Don't rewrite the whole artefact or file.

## Communication
- **Ask before assuming scope** on an ambiguous request. Rule 01 decides whether the request is in scope; this rule decides that you ask rather than interpret.
- **Outline the plan first if a task needs more than about 3 file changes,** and wait for confirmation.
- **Flag uncertainty** instead of choosing silently. Label every guess as an assumption, and say what would confirm it.

## Never
- **Never touch** real `.env` files, secrets, keys or credentials files. These are blocked outright in `.claude/settings.json`. Only `.env.example` with placeholder values is edited.
- **Never `git push --force`** to `main`, the integration branch or `release/*` (blocked). On your own feature branch, force-push only with explicit confirmation from the person running the session, and prefer `--force-with-lease`.
- **Never delete files outside the current task's scope.** If something outside the task looks wrong or unused, raise a `Q-###` — don't delete it.
