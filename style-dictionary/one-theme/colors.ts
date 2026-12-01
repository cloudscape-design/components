// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import merge from 'lodash/merge.js';

import { paletteTokens } from '../core/palette-values.js';
import { expandColorDictionary } from '../utils/index.js';
import { StyleDictionary } from '../utils/interfaces.js';
import { tokens as parentTokens } from '../visual-refresh/colors.js';

// One Theme color overrides; the full visual-refresh color set (parentTokens) is the base.
const tokens: StyleDictionary.ColorsDictionary = {
  // ── Opaque ─────────────────────────────────────────────────────────────
  colorGreyOpaque70: { light: 'rgba(0, 0, 0, 0.7)', dark: 'rgba(0, 0, 0, 0.7)' },

  // ── Body text ─────────────────────────────────────────────────────────────
  colorTextBodyDefault: { light: '{colorNeutral850}', dark: '{colorNeutral400}' },
  colorTextBodySecondary: { light: '{colorNeutral600}', dark: '{colorNeutral450}' },

  // ── Container / layout ────────────────────────────────────────────────────
  colorBackgroundLayoutMain: { light: '{colorNeutral100}', dark: '{colorNeutral1000}' },
  colorBackgroundLayoutAiDrawer: { light: '{colorNeutral100}', dark: '{colorNeutral1000}' },
  colorBackgroundLayoutPanelContent: { light: '{colorNeutral100}', dark: '{colorNeutral1000}' },

  colorBackgroundContainerHeader: { light: '{colorWhite}', dark: '{colorNeutral950}' },
  colorBackgroundContainerContent: { light: '{colorWhite}', dark: '{colorNeutral950}' },
  colorBorderDividerDefault: { light: '{colorNeutral300}', dark: '{colorNeutral750}' },
  colorBorderDividerInteractiveDefault: { light: '{colorNeutral500}', dark: '{colorNeutral600}' },
  colorBorderDividerSecondary: { light: '{colorNeutral250}', dark: '{colorNeutral800}' },
  colorBorderDividerTableGroup: { light: '{colorNeutral500}', dark: '{colorNeutral600}' },
  colorBorderLayout: { light: '{colorNeutral300}', dark: '{colorNeutral750}' },
  colorGapGlobalDrawer: { light: '{colorNeutral250}', dark: '{colorBlack}' },
  colorBackgroundModalOverlay: '{colorGreyOpaque70}',

  // ── Normal button ─────────────────────────────────────────────────────────
  colorBorderButtonNormalDefault: { light: '{colorNeutral500}', dark: '{colorNeutral600}' },
  colorBorderButtonNormalHover: { light: '{colorNeutral600}', dark: '{colorNeutral500}' },
  colorBorderButtonNormalActive: { light: '{colorNeutral400}', dark: '{colorNeutral500}' },
  colorBorderButtonNormalDisabled: { light: '{colorNeutral400}', dark: '{colorNeutral700}' },
  colorBackgroundButtonNormalDefault: { light: '{colorNeutral100}', dark: '{colorNeutral850}' },
  colorBackgroundButtonNormalHover: { light: '{colorNeutral150}', dark: '{colorNeutral800}' },
  colorBackgroundButtonNormalActive: { light: '{colorNeutral200}', dark: '{colorNeutral850}' },
  colorBackgroundButtonNormalDisabled: { light: '{colorWhite}', dark: '{colorNeutral950}' },
  colorTextButtonNormalDefault: { light: '{colorNeutral700}', dark: '{colorNeutral350}' },
  colorTextButtonNormalHover: { light: '{colorNeutral850}', dark: '{colorNeutral250}' },
  colorTextButtonNormalActive: { light: '{colorNeutral850}', dark: '{colorNeutral350}' },
  colorTextButtonNormalDisabled: { light: '{colorNeutral500}', dark: '{colorNeutral600}' },

  // Inline-link and icon buttons adopt the link hover color in one-theme.
  colorTextButtonInlineLinkHover: '{colorTextLinkHover}',
  colorTextButtonIconHover: '{colorTextLinkHover}',

  // ── Tertiary button ─────────────────────────────────────────────────────────
  colorBackgroundButtonLinkDefault: { light: 'transparent', dark: 'transparent' },
  colorBackgroundButtonLinkHover: { light: '{colorNeutral150}', dark: '{colorNeutral800}' },
  colorBackgroundButtonLinkActive: { light: '{colorNeutral250}', dark: '{colorNeutral850}' },
  colorBackgroundButtonLinkDisabled: { light: 'transparent', dark: 'transparent' },
  colorTextButtonLinkDefault: { light: '{colorNeutral700}', dark: '{colorNeutral350}' },
  colorTextButtonLinkHover: { light: '{colorNeutral700}', dark: '{colorNeutral250}' },
  colorTextButtonLinkActive: { light: '{colorNeutral700}', dark: '{colorNeutral300}' },
  colorTextButtonLinkDisabled: { light: '{colorNeutral500}', dark: '{colorNeutral650}' },

  // ── Primary button ────────────────────────────────────────────────────────
  colorBackgroundButtonPrimaryDefault: { light: '{colorNeutral800}', dark: '{colorNeutral300}' },
  colorBackgroundButtonPrimaryHover: { light: '{colorNeutral700}', dark: '{colorNeutral200}' },
  colorBackgroundButtonPrimaryActive: { light: '{colorNeutral800}', dark: '{colorNeutral300}' },
  colorTextButtonPrimaryDefault: { light: '{colorNeutral100}', dark: '{colorNeutral950}' },
  colorTextButtonPrimaryHover: { light: '{colorNeutral50}', dark: '{colorNeutral950}' },
  colorTextButtonPrimaryActive: { light: '{colorNeutral50}', dark: '{colorNeutral950}' },

  // ── Toggle button ─────────────────────────────────────────────────────────
  colorBackgroundToggleButtonNormalPressed: { light: '{colorPrimary50}', dark: '{colorNeutral1000}' },
  colorBorderToggleButtonNormalPressed: { light: '{colorPrimary600}', dark: '{colorPrimary500}' },
  colorTextToggleButtonNormalPressed: { light: '{colorNeutral900}', dark: '{colorWhite}' },

  // ── Toggle ─────────────────────────────────────────────────────────
  colorBackgroundToggleCheckedDisabled: {
    light: '{colorBackgroundControlDisabled}',
    dark: '{colorBackgroundControlDisabled}',
  },
  colorBackgroundToggleDefault: { light: '{colorNeutral650}', dark: '{colorNeutral500}' },
  colorShadowToggleHandle: { light: 'transparent', dark: 'transparent' },

  // ── Input / form ──────────────────────────────────────────────────────────
  colorBackgroundInputDefault: { light: '{colorWhite}', dark: '{colorNeutral1000}' },
  colorBackgroundInputDisabled: { light: '{colorNeutral250}', dark: '{colorNeutral800}' },
  colorBorderControlGroupDefault: { light: '{colorNeutral500}', dark: '{colorNeutral600}' },
  colorBorderInputDefault: { light: '{colorNeutral500}', dark: '{colorNeutral600}' },
  colorTextFormLabel: { light: '{colorNeutral850}', dark: '{colorNeutral350}' },
  colorTextFormSecondary: { light: '{colorNeutral600}', dark: '{colorNeutral500}' },
  colorTextLabel: { light: '{colorNeutral600}', dark: '{colorNeutral500}' },
  colorTextKeyValuePairsValue: { light: '{colorNeutral950}', dark: '{colorNeutral350}' },
  colorBorderInputFocused: { light: '{colorPrimary600}', dark: '{colorPrimary400}' },

  // ── Controls ──────────────────────────────────────────────────────────────
  colorBackgroundControlChecked: { light: '{colorPrimary600}', dark: '{colorPrimary500}' },
  colorBackgroundControlDefault: { light: '{colorWhite}', dark: '{colorNeutral950}' },
  colorBackgroundControlDisabled: { light: '{colorNeutral300}', dark: '{colorNeutral650}' },
  colorBorderControlDefault: { light: '{colorNeutral500}', dark: '{colorNeutral600}' },

  // ── Links ─────────────────────────────────────────────────────────────────
  colorTextLinkDefault: { light: '{colorNeutral850}', dark: '{colorNeutral350}' },
  colorTextLinkHover: { light: '{colorPrimary600}', dark: '{colorPrimary400}' },
  colorTextLinkSecondaryDefault: { light: '{colorNeutral850}', dark: '{colorNeutral350}' },
  colorTextLinkSecondaryHover: { light: '{colorPrimary600}', dark: '{colorPrimary400}' },
  colorTextLinkSecondaryDecorationDefault: '{colorTextLinkDecorationDefault}',
  colorTextLinkInfoDefault: { light: '{colorPrimary600}', dark: '{colorPrimary400}' },
  colorTextLinkInfoHover: { light: '{colorPrimary800}', dark: '{colorPrimary300}' },
  colorTextAccent: { light: '{colorPrimary600}', dark: '{colorPrimary400}' },
  colorTextLinkDecorationDefault: { light: '{colorNeutral500}', dark: '{colorNeutral600}' },

  // ── Selection / focus ─────────────────────────────────────────────────────
  colorBorderItemFocused: { light: '{colorPrimary600}', dark: '{colorPrimary500}' },
  colorBorderNotificationStackBarFocused: '{colorBorderItemFocused}',
  colorBorderItemSelected: { light: '{colorPrimary600}', dark: '{colorPrimary500}' },
  colorBorderItemPlaceholder: '{colorTransparent}',
  colorBackgroundItemSelected: { light: '{colorPrimary50}', dark: '{colorNeutral1000}' },
  colorBackgroundLayoutToggleSelectedDefault: { light: '{colorPrimary500}', dark: '{colorPrimary500}' },
  colorBackgroundLayoutToggleSelectedHover: { light: '{colorPrimary600}', dark: '{colorPrimary400}' },
  colorBackgroundLayoutToggleSelectedActive: { light: '{colorPrimary500}', dark: '{colorPrimary500}' },
  colorTextLayoutToggleSelected: { light: '{colorWhite}', dark: '{colorNeutral950}' },
  colorItemSelected: { light: '{colorPrimary600}', dark: '{colorPrimary400}' },

  // ── Segmented control ─────────────────────────────────────────────────────
  colorBackgroundSegmentActive: '{colorBackgroundToggleButtonNormalPressed}',
  colorBackgroundSegmentDefault: { light: 'transparent', dark: 'transparent' },
  colorBackgroundSegmentHover: { light: '{colorWhite}', dark: '{colorNeutral850}' },
  colorBackgroundSegmentDisabled: { light: 'transparent', dark: 'transparent' },
  colorBackgroundSegmentWrapper: { light: '{colorNeutral100}', dark: '{colorNeutral1000}' },
  colorBorderSegmentActive: '{colorBorderToggleButtonNormalPressed}',
  colorBorderSegmentHover: '{colorBorderButtonNormalDefault}',
  colorTextSegmentActive: '{colorTextToggleButtonNormalPressed}',
  colorTextSegmentDefault: '{colorTextButtonNormalDefault}',
  colorTextSegmentHover: '{colorTextButtonNormalHover}',

  // ── Slider / progress ─────────────────────────────────────────────────────
  colorBackgroundSliderRangeDefault: { light: '{colorPrimary600}', dark: '{colorPrimary500}' },
  colorBackgroundSliderHandleDefault: { light: '{colorPrimary600}', dark: '{colorPrimary500}' },
  colorBackgroundProgressBarValueDefault: { light: '{colorPrimary600}', dark: '{colorPrimary500}' },
  colorBackgroundProgressBarValueFlash: '{colorTextNotificationDefault}',
  colorBackgroundProgressBarFlash: { light: '{colorGreyOpaque10}', dark: '{colorGreyOpaque25}' },

  // ── Badge ─────────────────────────────────────────────────────────
  colorBackgroundBadgeGreen: { light: '{colorSuccess100}', dark: 'rgba(43, 181, 52, 0.2)' },
  colorBackgroundBadgeBlue: { light: '{colorInfo100}', dark: 'rgba(92, 127, 255, 0.2)' },
  colorBackgroundBadgeRed: { light: '{colorError100}', dark: 'rgba(255, 61, 61, 0.2)' },
  colorBackgroundBadgeYellow: { light: '{colorWarning100}', dark: 'rgba(251, 211, 50, 0.2)' },
  colorBackgroundBadgeGrey: { light: '{colorNeutral250}', dark: '{colorNeutral700}' },
  colorTextNotificationDefault: { light: '{colorNeutral800}', dark: '{colorNeutral250}' },
  colorTextNotificationYellow: { light: '{colorNeutral800}', dark: '{colorNeutral100}' },
  colorTextNotificationLinkDefault: { light: '{colorNeutral800}', dark: '{colorNeutral250}' },
  colorTextNotificationLinkHover: { light: '{colorNeutral950}', dark: '{colorWhite}' },
  colorBorderDividerNotification: { light: '{colorNeutral350}', dark: '{colorNeutral600}' },
  colorTextLinkInvertedDefault: '{colorNeutral100}',
  colorTextLinkInvertedHover: '{colorWhite}',
  colorTextInteractiveInvertedDefault: { light: '{colorNeutral800}', dark: '{colorNeutral100}' },
  colorTextInteractiveInvertedHover: { light: '{colorNeutral950}', dark: '{colorWhite}' },

  colorTextBadgeGreen: { light: '{colorSuccess600}', dark: '{colorSuccess200}' },
  colorTextBadgeBlue: { light: '{colorInfo700}', dark: '{colorInfo300}' },
  colorTextBadgeRed: { light: '{colorError700}', dark: '{colorError400}' },
  colorTextBadgeGrey: { light: '{colorNeutral850}', dark: '{colorNeutral300}' },

  // ── Visual accent ─────────────────────────────────────────────────────────
  // One Theme fills accents with alpha-blended tints — shade 100 in light mode, the hue at 20%
  // opacity in dark mode — matching the `colorBackgroundBadge*` treatment directly above. The
  // visual-refresh base uses opaque shade 50 / 1000 fills instead; see `visual-refresh/colors.ts`.
  //
  // `{colorError100}`, `{colorWarning100}`, `{colorInfo100}` and `{colorSuccess100}` resolve to
  // colorRed100, colorOneThemeYellow100, colorIndigo100 and colorGreen100 respectively under One
  // Theme's reference token mapping. Only the backgrounds are overridden; the
  // `colorTextVisualAccent*` foregrounds are inherited from the visual-refresh base and pick up
  // One Theme's hues through the same reference tokens.
  colorBackgroundVisualAccentRed: {
    light: '{colorError100}',
    dark: 'rgba(255, 61, 61, 0.2)',
  },
  colorBackgroundVisualAccentYellow: {
    light: '{colorWarning100}',
    dark: 'rgba(251, 211, 50, 0.2)',
  },
  colorBackgroundVisualAccentIndigo: {
    light: '{colorInfo100}',
    dark: 'rgba(92, 127, 255, 0.2)',
  },
  colorBackgroundVisualAccentGreen: {
    light: '{colorSuccess100}',
    dark: 'rgba(43, 181, 52, 0.2)',
  },
  colorBackgroundVisualAccentOrange: {
    light: 'rgba(255, 224, 214, 0.6)',
    dark: 'rgba(255, 75, 20, 0.2)',
  },
  colorBackgroundVisualAccentPurple: {
    light: 'rgba(242, 229, 255, 0.6)',
    dark: 'rgba(173, 92, 255, 0.2)',
  },
  colorBackgroundVisualAccentLime: {
    light: '{colorLime100}',
    dark: 'rgba(49, 184, 0, 0.2)',
  },
  colorBackgroundVisualAccentGrey: {
    light: '{colorNeutral250}',
    dark: '{colorNeutral700}',
  },
  colorBackgroundVisualAccentTeal: {
    light: 'rgba(204, 255, 252, 0.7)',
    dark: 'rgba(0, 173, 162, 0.2)',
  },
  colorBackgroundVisualAccentBlue: {
    light: 'rgba(209, 241, 255, 0.6)',
    dark: 'rgba(0, 153, 255, 0.2)',
  },
  colorBackgroundVisualAccentViolet: {
    light: 'rgba(232, 229, 255, 0.6)',
    dark: 'rgba(133, 117, 255, 0.2)',
  },
  colorBackgroundVisualAccentMagenta: {
    light: 'rgba(255, 224, 251, 0.6)',
    dark: 'rgba(255, 26, 224, 0.2)',
  },
  colorBackgroundVisualAccentPink: {
    light: 'rgba(255, 224, 240, 0.7)',
    dark: 'rgba(255, 51, 153, 0.2)',
  },
  colorBackgroundVisualAccentAmber: {
    light: 'rgba(255, 232, 189, 0.7)',
    dark: 'rgba(250, 111, 0, 0.2)',
  },

  // Foregrounds must be restated here rather than inherited. The visual-refresh base now uses a
  // badge-style treatment — a solid saturated fill with near-white inverted text — which would be
  // illegible on One Theme's pale, alpha-blended backgrounds. These are the tonal foregrounds that
  // pair with the tints above: a dark-enough shade of the same hue in light mode, a light shade in
  // dark mode. All 14 clear WCAG AA against their backgrounds in both modes.
  colorTextVisualAccentRed: { light: '{colorError700}', dark: '{colorError400}' },
  colorTextVisualAccentYellow: { light: '{colorWarning900}', dark: '{colorWarning200}' },
  colorTextVisualAccentIndigo: { light: '{colorInfo800}', dark: '{colorInfo300}' },
  colorTextVisualAccentGreen: { light: '{colorSuccess600}', dark: '{colorSuccess200}' },
  colorTextVisualAccentGrey: { light: '{colorNeutral850}', dark: '{colorNeutral300}' },
  colorTextVisualAccentOrange: { light: paletteTokens.colorOrange700!, dark: paletteTokens.colorOrange300! },
  colorTextVisualAccentPurple: { light: paletteTokens.colorPurple600!, dark: paletteTokens.colorPurple300! },
  colorTextVisualAccentLime: { light: paletteTokens.colorLime700!, dark: paletteTokens.colorLime300! },
  colorTextVisualAccentTeal: { light: paletteTokens.colorTeal600!, dark: paletteTokens.colorTeal300! },
  colorTextVisualAccentBlue: { light: paletteTokens.colorBlue600!, dark: paletteTokens.colorBlue300! },
  colorTextVisualAccentViolet: { light: paletteTokens.colorViolet600!, dark: paletteTokens.colorViolet300! },
  colorTextVisualAccentMagenta: { light: paletteTokens.colorMagenta700!, dark: paletteTokens.colorMagenta400! },
  colorTextVisualAccentPink: { light: paletteTokens.colorPink700!, dark: paletteTokens.colorPink300! },
  colorTextVisualAccentAmber: { light: paletteTokens.colorAmber700!, dark: paletteTokens.colorAmber300! },

  // Flashbar
  colorBackgroundFlashbarError: { light: '#fceded', dark: '#460303' },
  colorBackgroundFlashbarInfo: { light: '#eaeffc', dark: '#08144f' },
  colorBackgroundFlashbarSuccess: { light: '#e9fce7', dark: '#03220d' },
  colorBackgroundFlashbarWarning: { light: '#fcfadb', dark: '#372603' },
  colorTextFlashbarIconInfo: { light: '{colorInfo600}', dark: '{colorInfo400}' },
  colorTextFlashbarIconSuccess: { light: '{colorSuccess600}', dark: '{colorSuccess500}' },
  colorBackgroundNotificationStackBar: { light: '{colorNeutral100}', dark: '{colorNeutral850}' },
  colorBackgroundNotificationStackBarActive: { light: '{colorNeutral200}', dark: '{colorNeutral850}' },
  colorBackgroundNotificationStackBarHover: { light: '{colorNeutral150}', dark: '{colorNeutral800}' },
  colorBorderNotificationStackBar: { light: '{colorNeutral500}', dark: '{colorNeutral600}' },
  colorBorderNotificationStackBarActive: { light: '{colorNeutral400}', dark: '{colorNeutral500}' },
  colorBorderNotificationStackBarHover: { light: '{colorNeutral600}', dark: '{colorNeutral500}' },
  colorTextNotificationStackBar: { light: '{colorNeutral700}', dark: '{colorNeutral350}' },

  // Alert
  colorBackgroundAlertError: { light: '#fceded', dark: '#460303' },
  colorBackgroundAlertInfo: { light: '#eaeffc', dark: '#08144f' },
  colorBackgroundAlertSuccess: { light: '#e9fce7', dark: '#03220d' },
  colorBackgroundAlertWarning: { light: '#fcfadb', dark: '#372603' },
  colorTextAlertDefault: '{colorTextNotificationDefault}',

  // ── Status border ───────────────────────────────────────────────────────────
  colorBorderStatusError: { light: '{colorError600}', dark: '{colorError500}' },
  colorBorderStatusInfo: { light: '{colorInfo600}', dark: '{colorInfo400}' },
  colorBorderStatusSuccess: { light: '{colorSuccess600}', dark: '{colorSuccess300}' },
  colorBorderStatusWarning: { light: '{colorWarning900}', dark: '{colorWarning300}' },

  // ── Status text ───────────────────────────────────────────────────────────
  colorTextAlertIconInfo: { light: '{colorInfo600}', dark: '{colorInfo400}' },
  colorTextAlertIconSuccess: { light: '{colorSuccess600}', dark: '{colorSuccess500}' },
  colorTextStatusInfo: { light: '{colorInfo600}', dark: '{colorInfo300}' },
  colorTextStatusSuccess: { light: '{colorSuccess600}', dark: '{colorSuccess200}' },
  colorTextStatusWarning: { light: '{colorWarning900}', dark: '{colorWarning300}' },
  colorTextStatusError: { light: '{colorError600}', dark: '{colorError400}' },

  // ── Dropdown & Popover ─────────────────────────────────────────────────
  colorTextDropdownItemFilterMatch: { light: '{colorPrimary600}', dark: '{colorPrimary500}' },
  colorBackgroundDropdownItemFilterMatch: { light: '{colorNeutral200}', dark: '{colorNeutral1000}' },
  colorBackgroundDropdownItemDefault: { light: '{colorWhite}', dark: '{colorNeutral800}' },
  colorBackgroundDropdownItemHover: { light: '{colorNeutral200}', dark: '{colorNeutral900}' },
  colorBackgroundPopover: { light: '{colorWhite}', dark: '{colorNeutral800}' },
  colorBorderPopover: { light: '{colorNeutral400}', dark: '{colorNeutral600}' },

  // ── Status indicator backgrounds (alpha values — no palette token available) ──
  colorBackgroundStatusIndicatorInfo: { light: '{colorInfo50}', dark: '#5c7fff20' },
  colorBackgroundStatusIndicatorWarning: { light: '{colorWarning50}', dark: '#fbd33220' },
  colorBackgroundStatusIndicatorSuccess: { light: '{colorSuccess50}', dark: '#2bb53420' },
  colorBackgroundStatusIndicatorError: { light: '{colorError50}', dark: '#ff7a7a20' },
  colorBackgroundStatusIndicatorNeutral: { light: '{colorNeutral200}', dark: '{colorNeutral800}' },

  // ── Table ─────────────────────────────────────────────────────────────────
  colorBackgroundCellShaded: { light: '{colorNeutral200}', dark: '{colorNeutral900}' },
  colorBorderCellShaded: { light: '{colorNeutral300}', dark: '{colorNeutral700}' },

  // ── Breadcrumb ────────────────────────────────────────────────────────────
  colorTextBreadcrumbCurrent: { light: '{colorNeutral950}', dark: '{colorNeutral250}' },

  // ── Tile ─────────────────────────────────────────────────────────────────
  colorBackgroundTilesDisabled: { light: '{colorNeutral250}', dark: '{colorNeutral800}' },

  // ── Side Nav ─────────────────────────────────────────────────────────────────
  colorTextSideNavigationItemActive: { light: '{colorPrimary600}', dark: '{colorPrimary300}' },
  colorTextSideNavigationItemActiveCollapsed: { light: '{colorNeutral100}', dark: '{colorNeutral1000}' },
  colorTextSideNavigationItemDefault: { light: '{colorTextBodyDefault}', dark: '{colorTextBodyDefault}' },
  colorBackgroundSideNavigationItemActive: { light: 'transparent', dark: 'transparent' },
  colorBackgroundSideNavigationItemActiveCollapsed: { light: '{colorPrimary500}', dark: '{colorPrimary500}' },
  colorBackgroundSideNavigationItemIconHover: {
    light: '{colorPrimary50}',
    dark: '{colorBackgroundStatusIndicatorInfo}',
  },

  // ── Dropzone ──────────────────────────────────────────────────────────────
  colorDropzoneBackgroundDefault: { light: '{colorWhite}', dark: '{colorNeutral850}' },
  colorDropzoneBackgroundHover: { light: '{colorPrimary50}', dark: '{colorPrimary1000}' },
  colorDropzoneTextDefault: { light: '{colorNeutral650}', dark: '{colorNeutral350}' },
  colorDropzoneTextHover: { light: '{colorNeutral650}', dark: '{colorNeutral350}' },
  colorDropzoneBorderDefault: { light: '{colorNeutral500}', dark: '{colorNeutral600}' },
  colorDropzoneBorderHover: { light: '{colorPrimary900}', dark: '{colorPrimary300}' },

  // ── Code view ─────────────────────────────────────────────────────────────
  colorBackgroundCodeView: { light: '{colorNeutral150}', dark: '{colorNeutral800}' },
  colorBorderCodeView: '{colorBorderDividerDefault}',

  // ── GenAI chat ────────────────────────────────────────────────────────────
  colorBackgroundChatBubbleIncoming: { light: '{colorNeutral250}', dark: '{colorNeutral900}' },
};

const expandedTokens: StyleDictionary.ExpandedColorScopeDictionary = merge(
  {},
  parentTokens,
  expandColorDictionary(tokens)
);

export { expandedTokens as tokens };
export const mode: StyleDictionary.ModeIdentifier = 'color';
