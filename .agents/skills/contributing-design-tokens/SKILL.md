---
name: contributing-design-tokens
description: Adds, renames, publishes or makes themeable Cloudscape design tokens in the components repo (style-dictionary/, token metadata, SCSS usage, token snapshots). Use when a change touches style-dictionary/, token-names.ts, token metadata (public/themeable/description), or when asked to add a design token, expose a token to builders, make a token themeable, or theme a component.
---

# Contributing design tokens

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

## Rules

Each rule comes from review feedback or a revert on past token PRs.

1. **Name by role, not value.** `fontWeightDisplayLBold` was renamed to `fontWeightDisplayL`: "Bold" told builders they must keep it 700. Reuse the words sibling tokens already use (`fontFamilyHeading` matches `colorTextHeadingDefault`; `Horizontal`, not `PaddingInline`). Match Style API slot names where one exists (`progressBar`/`progressValue`).
2. **One token per surface.** A shared "notification" token for alert and flashbar was split, because builders theme them separately. Before making a token themeable, grep every SCSS usage: a wizard separator used the same border token and would have changed color with it. Detach such usages first. Don't swap a rule to a broader token if builders may already theme the specific one (app layout toolbar).
3. **Reference existing tokens.** A new token's default should be the token it replaces (`'{colorTextBodyDefault}'`), so the PR has no visual diff. Related tokens reference each other (slider `Range` → `Handle`) rather than copy values. Use `{colorBlack}` over `#000000`, and semantic palette names (`colorPrimary*`, `colorInfo*`) over hues like `colorIndigo*`. Delete SCSS constants that only re-alias a token.
4. **Use visual contexts, not variant tokens.** Progress bar `...InFlash` tokens should have been flashbar context overrides of the base tokens. They are now stuck private, and removing them was reverted twice.
5. **Theme differences go in values, not names or selectors.** No `OneTheme`/`RefreshOnly` in token names. Give each theme its own token value instead of a `one-theme-only` SCSS rule; if a scoped rule is unavoidable, comment why.
6. **Don't retune shared tokens for one component.** Changing shared One Theme motion tokens for side navigation would have changed every animation using them. Add component tokens instead.
7. **Values must pass the theming schema.** Link underline tokens defaulted to `currentColor`, which theming rejects, and an explicit color changed focus styles. They were reverted. Check the default is a value builders could also set.
8. **Public tokens are forever.** Making the public `colorBackgroundCodeView` private was caught in review as breaking. Changing a public spacing token's meaning was flagged too. Rename freely while private; that is why action card tokens were renamed in the same PR that published them.
9. **Keep PRs single-purpose.** PRs that mixed token work with theme restyles or new props were reverted to unblock releases (flashbar restyle, letter spacing, icon size). Each relanded only once split.
10. **Descriptions are public docs.** One sentence on where the token applies. A badge token description implied icons have a badge prop; it was reworded.
11. **Check layout for spacing and size tokens.** Making input padding themeable turned a fixed `block-size` into `min-block-size`, and moved prompt input from 30 to 32px. Look for components that derive size from the token.
12. **No new dev pages for one token.** Add it to an existing page in `pages/theming/`.

## Task: add a token

1. Add the name to `token-names.ts` (keep the existing order of its group).
2. Add the base value in `visual-refresh/<category>.ts`, referencing an existing token (rule 3).
3. Override in `classic/` or `one-theme/` only where that theme's value differs.
4. Add metadata with a description. Decide `public`/`themeable` now (see next task).
5. Replace the hard-coded value or old token in the component's SCSS with `awsui.$new-token`.
6. Run the verification loop.

## Task: make a token public and/or themeable

Ask: would a builder change it to restyle something, and does the component still work afterwards?

- **Yes:** set `public: true, themeable: true` and write the description.
- **No:** keep it private. Typical cases: copies of other tokens, layout math (offsets used in calculations), single-theme tokens, placement variants. If asked to publish one, explain why it should stay private.

Then:

- [ ] Grep all usages (`git grep -n 'token-name' src`); split or detach unrelated ones (rule 2).
- [ ] Check every state of the component is covered (default, hover, active, disabled, ...). Publish them together.
- [ ] For spacing/size tokens: check layout (rule 11).
- [ ] Rename first if the name breaks rule 1 or 5. That is free only while private.
- [ ] Show it on an existing `pages/theming/` page (rule 12).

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
