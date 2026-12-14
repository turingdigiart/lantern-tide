# Tidelight development

- Edit the sources in `src/`. The shell, styles, artwork and game scripts are assembled by `src/build.cjs`. Keep the script order and offline behavior intact.
- Preserve each file's original encoding and line endings. Avoid automatic normalization of the embedded art source.
- Build into a fresh directory outside the checkout. Keep generated HTML, captures, saves, machine settings and credentials out of Git.
- Run both Node checks in `tests/` and run `tests/play.py` against the rebuilt HTML. Check narrow portrait and landscape views when changing input or layout.
- Record nontrivial fixes in `docs/DEV_EXPERIENCE.md` with the symptom, cause, fix and scope. Retain the license notice.
- On each machine, load shared methods explicitly from the local index. Keep their original text outside this repository.
