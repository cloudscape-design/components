# Design token PR lessons

Review feedback and reverts behind each rule in `SKILL.md`. Read when a rule needs context or a reviewer disputes it.

| Rule | PR | What happened |
|---|---|---|
| 1 Name by role | [#4448](https://github.com/cloudscape-design/components/pull/4448) | `fontWeightDisplayLBold` implied the weight must stay bold; renamed to `fontWeightDisplayL`. |
| 1 Name by role | [#4267](https://github.com/cloudscape-design/components/pull/4267) | Renamed to `fontFamilyHeading` to match `colorTextHeadingDefault`. |
| 1 Name by role | [#4194](https://github.com/cloudscape-design/components/pull/4194) | Progress bar token names aligned with Style API slots (`progressBar`, `progressValue`). |
| 1 Name by role | [#4534](https://github.com/cloudscape-design/components/pull/4534) | Used `Horizontal` instead of `PaddingInline` to match existing tokens. |
| 2 One per surface | [#4401](https://github.com/cloudscape-design/components/pull/4401) | Separate alert and flashbar tokens instead of a shared "notification" one. |
| 2 One per surface | [#4535](https://github.com/cloudscape-design/components/pull/4535) | Wizard separator used the token being made themeable; moved to `colorBorderDividerDefault` first. |
| 2 One per surface | [#4598](https://github.com/cloudscape-design/components/pull/4598) | Panel vs. toolbar tokens; lowering specificity would break builders who themed the toolbar. |
| 3 Reference existing | [#4178](https://github.com/cloudscape-design/components/pull/4178) | `Range` tokens changed to reference `Handle` tokens instead of copying values. |
| 3 Reference existing | [#4537](https://github.com/cloudscape-design/components/pull/4537) | Defaulted to `colorTextBodyDefault`: no visual change. |
| 3 Reference existing | [#4598](https://github.com/cloudscape-design/components/pull/4598) | `#000000` → `{colorBlack}`; `colorIndigo*` → `colorPrimary*`/`colorInfo*`. |
| 3 Remove alias layers | [#4267](https://github.com/cloudscape-design/components/pull/4267), [#4453](https://github.com/cloudscape-design/components/pull/4453) | Legacy SCSS constants that only re-alias a token are unnecessary. |
| 4 Visual contexts | [#4194](https://github.com/cloudscape-design/components/pull/4194) | `InFlash` tokens should be flashbar context overrides; kept private. |
| 5 No theme in names | [#5432](https://github.com/cloudscape-design/components/pull/5432) | Removed `RefreshOnly`/`OneTheme` names from private tokens with zero value change. |
| 5 Values over mixins | [#5351](https://github.com/cloudscape-design/components/pull/5351) | Reviewer asked for per-theme token values instead of a `one-theme-only` rule. |
| 6 Component motion | [#4867](https://github.com/cloudscape-design/components/pull/4867) | Changing shared One Theme motion tokens would retune every component; added component tokens. |
| 7 Schema | [#4621](https://github.com/cloudscape-design/components/pull/4621) → [#4635](https://github.com/cloudscape-design/components/pull/4635) | Link underline tokens defaulted to `currentColor`, which theming rejects; partially reverted. |
| 8 Public is forever | [#5293](https://github.com/cloudscape-design/components/pull/5293) | Making `colorBackgroundCodeView` private would break consumers; kept public. |
| 8 Public is forever | [#4831](https://github.com/cloudscape-design/components/pull/4831) | Changing a public themeable spacing token flagged as technically breaking. |
| 8 Rename while private | [#4994](https://github.com/cloudscape-design/components/pull/4994) | Action card tokens renamed and published together, a month after launch. |
| 9 Single purpose | [#4671](https://github.com/cloudscape-design/components/pull/4671) → [#4683](https://github.com/cloudscape-design/components/pull/4683) | Flashbar restyle with token changes reverted. |
| 9 Single purpose | [#5335](https://github.com/cloudscape-design/components/pull/5335) → [#5352](https://github.com/cloudscape-design/components/pull/5352) | Letter-spacing change reverted, relanded in #5351. |
| 9 Single purpose | [#4514](https://github.com/cloudscape-design/components/pull/4514) → [#4570](https://github.com/cloudscape-design/components/pull/4570) | Icon size + provider props reverted; size relanded alone in #4580. |
| 10 Descriptions | [#4585](https://github.com/cloudscape-design/components/pull/4585) | Description implied icons support a badge prop; reworded to where it applies. |
| Layout | [#4433](https://github.com/cloudscape-design/components/pull/4433) | Themeable input spacing: `block-size` → `min-block-size`; prompt input height moved 30→32px. |
| Pages | [#4178](https://github.com/cloudscape-design/components/pull/4178) | New theming dev page dropped; use existing `pages/theming/` pages. |
