---
name: design-token-editing
description: Adds, renames, publishes or makes themeable Cloudscape design tokens in the components repo (style-dictionary/, token metadata, SCSS usage, token snapshots). Use when a change touches style-dictionary/, token-names.ts, token metadata (public/themeable/description), or when asked to add a design token, expose a token to builders, make a token themeable, or theme a component.
---

# Editing design tokens

Tokens are defined in `style-dictionary/` and consumed in SCSS as `awsui.$token-name`.
Once a token is `public: true`, it is API: builders reference it in themes and code.

## Where things live

| File                                                                | Role                                                               |
| ------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `style-dictionary/utils/token-names.ts`                             | Type union of every token name. Edit by hand.                      |
| `style-dictionary/visual-refresh/<category>.ts`                     | Base values. Classic and One Theme merge these in.                 |
| `style-dictionary/classic/<category>.ts`, `one-theme/<category>.ts` | Overrides only where the theme differs.                            |
| `style-dictionary/visual-refresh/metadata/<category>.ts`            | `description`, `public`, `themeable`. Shared by all themes.        |
| `style-dictionary/*/contexts/*.ts`                                  | Per-context values (flashbar, header, top navigation, alert, ...). |
| `src/internal/generated/styles/tokens.d.ts`                         | Hand-kept JS exports; edit only if TS code imports the token.      |

## Finding a token

Each token has two spellings. Search for both.

| Where                                        | Form                | Example                    |
| -------------------------------------------- | ------------------- | -------------------------- |
| `style-dictionary/` definitions and metadata | camelCase           | `spaceSegmentGap`          |
| SCSS files in `src/`                         | kebab-case with `$` | `awsui.$space-segment-gap` |

```bash
git grep -n -e 'spaceSegmentGap' -e 'space-segment-gap'
```

## Rules

1. **Name by role, not value.** A name must not fix the value (`fontWeightDisplayL`, not `fontWeightDisplayLBold`), so builders can change it. Reuse the words sibling tokens already use (`Heading`, `Horizontal`, `Default/Hover/Active/Disabled`). Match Style API slot names where one exists.
2. **One token per surface.** Don't share a token between parts that builders would theme separately, such as two components. Before making a token themeable, find every usage and detach the ones that should not change with it. Don't move a rule to a broader token when builders may already theme the specific one.
3. **Reference existing tokens.** A new token's default is the token or value it replaces (`'{colorTextBodyDefault}'`), so adding it causes no visual change. Related tokens reference each other instead of copying values. Use palette references (`{colorBlack}`) over raw values, and semantic palette names (`colorPrimary*`, `colorInfo*`) over hue names. Delete SCSS constants that only re-alias a token.
4. **Use visual contexts, not variant tokens.** When a component looks different inside another (for example inside a flashbar), override the base token in that context file. Don't add `...InFlash`-style tokens.
5. **Theme differences go in values, not names or selectors.** Token names never contain a theme (`OneTheme`, `RefreshOnly`). Give each theme its own value instead of a `one-theme-only` SCSS rule; if a scoped rule is unavoidable, comment why.
6. **Don't retune shared tokens for one component.** Changing a shared token changes every component that uses it. Add component tokens instead.
7. **Values must pass the theming schema.** A themeable token's default must be a value builders could also set. `currentColor` is rejected.
8. **Public tokens are forever.** Never rename, remove or make private a public token, or change what it means. Renames are free only while a token is private, so fix the name before publishing.
9. **Descriptions are public docs.** One sentence on where the token applies. Don't imply a component prop or feature that doesn't exist.
10. **No new dev pages for token changes.** Updating an existing `pages/theming/` page is optional too.

## Task: add a token

1. Add the name to `token-names.ts` (keep the existing order of its group).
2. Add the base value in `visual-refresh/<category>.ts`, referencing an existing token (rule 3).
3. Override in `classic/` or `one-theme/` only where that theme's value differs.
4. Add metadata with a description. Decide `public`/`themeable` now (see next task).
5. Replace the hard-coded value or old token in the component's SCSS with `awsui.$new-token`.
6. Run the verification loop.

## Task: make a token public and/or themeable

The two flags are independent. Change only the one the task asks for, and keep the other as it is.

| Flag        | Effect                                          | Examples                                   |
| ----------- | ----------------------------------------------- | ------------------------------------------ |
| `public`    | Token is exported for builders (SCSS, JS, docs) | `spaceStaticL` is public but not themeable |
| `themeable` | Token can be set in a theme (`applyTheme`)      | `shadowDialog` is themeable but private    |

Before turning either flag on, ask: would a builder change it to restyle something, and does the component still work afterwards? If not, leave it off. Typical cases: copies of other tokens, layout math (offsets used in calculations), single-theme tokens, placement variants. If asked to change one of these, explain why it should stay as it is.

Write or update the description whenever a token becomes public.

Then:

- [ ] Find all usages in both spellings (see Finding a token); split or detach unrelated ones (rule 2).
- [ ] Check every state of the component is covered (default, hover, active, disabled, ...). Publish them together.
- [ ] Rename first if the name breaks rule 1 or 5. That is free only while private.

## Task: rename or remove a token

- Private: rename both spellings across all themes, contexts, `token-names.ts`, metadata and SCSS. Prove no value changes (below).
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

Visual regression runs only in CI. If it fails, list the diffs and whether you expect them in the PR. Never override the check yourself; a human reviews the report and decides.

## PR

- Title: `feat: ...` for new public tokens, `chore: ...` otherwise (see `AGENTS.md`).
- Description: list each token with old → new state (private → public, themeable) and its default value, and state the expected visual diff (usually none).
