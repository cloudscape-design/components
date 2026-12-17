---
name: contributing-design-tokens
description: Adds, renames, publishes or makes themeable Cloudscape design tokens in the components repo (style-dictionary/, token metadata, SCSS usage, token snapshots). Use when a change touches style-dictionary/, token-names.ts, token metadata (public/themeable/description), or when asked to add a design token, expose a token to builders, make a token themeable, or theme a component.
---

# Contributing design tokens

Tokens are defined in `style-dictionary/` and consumed in SCSS as `awsui.$token-name`.
Once a token is `public: true`, it is API: builders reference it in themes and code.

## Where things live

| File | Role |
|---|---|
| `style-dictionary/utils/token-names.ts` | Type union of every token name. Edit by hand. |
| `style-dictionary/visual-refresh/<category>.ts` | Base values. Classic and One Theme merge these in. |
| `style-dictionary/classic/<category>.ts`, `one-theme/<category>.ts` | Overrides only where the theme differs. |
| `style-dictionary/visual-refresh/metadata/<category>.ts` | `description`, `public`, `themeable`. Shared by all themes. |
| `style-dictionary/*/contexts/*.ts` | Per-context values (flashbar, header, top navigation, alert, ...). |
| `src/internal/generated/styles/tokens.d.ts` | Hand-kept JS exports; edit only if TS code imports the token. |

## Rules (from past PR feedback)

1. **Name by role, not value.** `fontWeightDisplayL`, not `fontWeightDisplayLBold`; a builder must be free to change it. Reuse the family words already in use (`heading`, `horizontal`, `Default/Hover/Active/Disabled`) and the matching Style API slot names.
2. **One token per surface.** Don't share a token across components that a builder would theme separately (alert vs. flashbar). Before making a token themeable, grep every SCSS usage; detach usages that should not change with it.
3. **Default to an existing token.** A new token's value should reference the token it replaces (`'{colorTextBodyDefault}'`), so the PR has zero visual diff. Reference palette tokens (`{colorBlack}`, `{colorPrimary600}`), never raw hex or theme-specific palette names.
4. **Use visual contexts, not variant tokens.** Don't add `...InFlash`-style tokens; redefine the base token in the context file.
5. **Theme differences go in values, not names.** No `OneTheme`/`RefreshOnly` in names, and prefer a per-theme token value over a `one-theme-only` SCSS rule.
6. **Component-specific motion.** Don't retune shared motion tokens for one component in one theme; add component tokens.
7. **Values must pass the theming schema.** Themeable tokens can't default to values the schema rejects (for example `currentColor`).
8. **Public tokens are forever.** Never rename, remove or make private a public token, or change what it means. Rename freely while it is still private.
9. **Keep PRs single-purpose.** Publishing tokens and restyling a theme in one PR led to reverts. Split them.
10. **Descriptions are public docs.** One sentence, saying where the token applies. Don't imply a component prop that doesn't exist.

## Task: add a token

1. Add the name to `token-names.ts` (keep the existing order of its group).
2. Add the base value in `visual-refresh/<category>.ts`, referencing an existing token (rule 3).
3. Override in `classic/` or `one-theme/` only where that theme's value differs.
4. Add metadata with a description. Decide `public`/`themeable` now (see next task).
5. Replace the hard-coded value or old token in the component's SCSS with `awsui.$new-token`. Remove SCSS constants that only re-alias the token.
6. Run the verification loop.

## Task: make a token public and/or themeable

Ask: would a builder change it to restyle something, and does the component still work afterwards?

- **Yes:** set `public: true, themeable: true` and write the description.
- **No:** keep it private. Typical cases: copies of other tokens, layout math (offsets used in calculations), single-theme tokens, placement variants. If asked to publish one, explain why it should stay private.

Then:

- [ ] Grep all usages (`git grep -n 'token-name' src`); split or detach unrelated ones (rule 2).
- [ ] Check every state of the component is covered (default, hover, active, disabled, ...). Publish them together.
- [ ] For spacing/size tokens: check layout. A fixed `block-size` may need `min-block-size`, and other components derived from the same token shift too.
- [ ] Rename first if the name breaks rule 1 or 5. That is free only while private.
- [ ] Add the token to an existing page in `pages/theming/` instead of a new page.

## Task: rename or remove a token

- Private: rename across all themes, contexts, `token-names.ts`, metadata and SCSS. Prove no value changes (below).
- Public: don't. theming-core has no aliases yet, and a plain `old: '{new}'` reference stops builder themes that set the old name from having any effect. Raise it with maintainers.

## Verification loop

```bash
INCLUDE_ONE_THEME=true npm run build           # full build; One Theme only builds when enabled (CI enables it)
TZ=UTC npx jest -u -c jest.unit.config.js src/__tests__/snapshot-tests   # design-tokens.test.ts.snap
TZ=UTC npx jest -c jest.unit.config.js src/
npm run lint
# needs `npm start` and ChromeDriver; updates src/__integ__/__snapshots__/themes.test.ts.snap
NODE_OPTIONS=--experimental-vm-modules npx jest -u -c jest.integ.config.js src/__integ__/themes.test.ts
```

Review snapshot diffs before committing. Expect only the tokens you touched.
For refactors that should be invisible, compare resolved values per theme, mode and context against `main`; any difference is a bug.
If the integ test can't run locally, say so in the PR; CI runs it.

Visual regression runs only in CI. If a diff is intended, comment `/override-check visual-regression <reason>` after checking the report.

## PR

- Title: `feat: ...` for new public tokens, `chore: ...` otherwise (see `AGENTS.md`).
- Description: list each token with old → new state (private → public, themeable) and its default value, and state the expected visual diff (usually none).

Evidence for each rule: [references/pr-lessons.md](references/pr-lessons.md).
