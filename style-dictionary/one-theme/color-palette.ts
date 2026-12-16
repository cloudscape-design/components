// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import merge from 'lodash/merge.js';
import pick from 'lodash/pick.js';

import { ReferenceTokens } from '@cloudscape-design/theming-build';

import { paletteTokens as brand } from '../core/palette-values.js';
import { expandColorDictionary, expandReferenceTokens } from '../utils/index.js';
import { StyleDictionary } from '../utils/interfaces.js';
import { referenceTokens as vrReferenceTokens, tokens as parentTokens } from '../visual-refresh/color-palette.js';

/**
 * @deprecated These color palette tokens are deprecated and may be removed in a future version.
 * Use semantic reference tokens instead:
 * - colorNeutralGrey* → colorNeutral*
 * - colorIndigo* → colorPrimary* or colorInfo*
 * - colorRed* → colorError*
 * - colorGreen* → colorSuccess*
 * - colorYellow* → colorWarning*
 *
 * Reference tokens provide better semantic meaning and consistency across themes.
 */
const tokens: StyleDictionary.ColorPaletteDictionary = {
  ...pick(brand, [
    'colorNeutralGrey50',
    'colorNeutralGrey100',
    'colorNeutralGrey150',
    'colorNeutralGrey200',
    'colorNeutralGrey250',
    'colorNeutralGrey300',
    'colorNeutralGrey350',
    'colorNeutralGrey400',
    'colorNeutralGrey450',
    'colorNeutralGrey500',
    'colorNeutralGrey550',
    'colorNeutralGrey600',
    'colorNeutralGrey650',
    'colorNeutralGrey700',
    'colorNeutralGrey750',
    'colorNeutralGrey800',
    'colorNeutralGrey850',
    'colorNeutralGrey900',
    'colorNeutralGrey950',
    'colorNeutralGrey1000',
    'colorIndigo50',
    'colorIndigo100',
    'colorIndigo200',
    'colorIndigo300',
    'colorIndigo400',
    'colorIndigo500',
    'colorIndigo600',
    'colorIndigo700',
    'colorIndigo800',
    'colorIndigo900',
    'colorIndigo1000',
    'colorGreen50',
    'colorGreen200',
    'colorGreen500',
    'colorGreen600',
    'colorGreen700',
    'colorGreen900',
    'colorGreen1000',
    'colorRed50',
    'colorRed400',
    'colorRed600',
    'colorRed900',
    'colorRed1000',
    'colorPurple400',
    'colorPurple700',
    'colorAmber400',
    'colorAmber500',
    'colorAwsSquidInk',
    'colorTransparent',
    'colorBlack',
    'colorWhite',
  ]),
};

// One Theme's warning scale. It differs from the shared yellow palette in the lighter steps.
const warningPalette = {
  50: '#fffde5',
  100: '#fffbbd',
  200: '#fff78a',
  300: '#fced69',
  400: '#fce255',
  500: '#fbd332',
  800: '#9e6900',
  900: '#855900',
  950: '#573a00',
  1000: '#191100',
};

// Reference tokens for one-theme theme
const referenceTokens: ReferenceTokens = {
  color: {
    primary: {
      50: brand.colorIndigo50,
      100: brand.colorIndigo100,
      200: brand.colorIndigo200,
      300: brand.colorIndigo300,
      400: brand.colorIndigo400,
      500: brand.colorIndigo500,
      600: brand.colorIndigo600,
      700: brand.colorIndigo700,
      800: brand.colorIndigo800,
      900: brand.colorIndigo900,
      1000: brand.colorIndigo1000,
    },
    neutral: {
      50: brand.colorNeutralGrey50,
      100: brand.colorNeutralGrey100,
      150: brand.colorNeutralGrey150,
      200: brand.colorNeutralGrey200,
      250: brand.colorNeutralGrey250,
      300: brand.colorNeutralGrey300,
      350: brand.colorNeutralGrey350,
      400: brand.colorNeutralGrey400,
      450: brand.colorNeutralGrey450,
      500: brand.colorNeutralGrey500,
      550: brand.colorNeutralGrey550,
      600: brand.colorNeutralGrey600,
      650: brand.colorNeutralGrey650,
      700: brand.colorNeutralGrey700,
      750: brand.colorNeutralGrey750,
      800: brand.colorNeutralGrey800,
      850: brand.colorNeutralGrey850,
      900: brand.colorNeutralGrey900,
      950: brand.colorNeutralGrey950,
      1000: brand.colorNeutralGrey1000,
    },
    error: {
      50: brand.colorRed50,
      100: brand.colorRed100,
      300: brand.colorRed300,
      400: brand.colorRed400,
      500: brand.colorRed500,
      600: brand.colorRed600,
      700: brand.colorRed700,
      800: brand.colorRed800,
      900: brand.colorRed900,
      950: brand.colorRed950,
      1000: brand.colorRed1000,
    },
    success: {
      50: brand.colorGreen50,
      100: brand.colorGreen100,
      200: brand.colorGreen200,
      300: brand.colorGreen300,
      500: brand.colorGreen500,
      600: brand.colorGreen600,
      700: brand.colorGreen700,
      800: brand.colorGreen800,
      950: brand.colorGreen950,
      1000: brand.colorGreen1000,
    },
    warning: {
      50: warningPalette[50],
      100: warningPalette[100],
      200: warningPalette[200],
      300: warningPalette[300],
      400: warningPalette[400],
      500: warningPalette[500],
      800: warningPalette[800],
      900: warningPalette[900],
      950: warningPalette[950],
      1000: warningPalette[1000],
    },
    info: {
      50: brand.colorIndigo50,
      100: brand.colorIndigo100,
      300: brand.colorIndigo300,
      400: brand.colorIndigo400,
      500: brand.colorIndigo500,
      600: brand.colorIndigo600,
      700: brand.colorIndigo700,
      900: brand.colorIndigo900,
      800: brand.colorIndigo800,
      950: brand.colorIndigo950,
      1000: brand.colorIndigo1000,
    },
  },
};

const expandedTokens: StyleDictionary.ExpandedColorScopeDictionary = merge(
  {},
  parentTokens,
  expandColorDictionary(tokens)
);
const expandedReferenceTokens: ReferenceTokens = expandReferenceTokens(merge({}, vrReferenceTokens, referenceTokens));

export const mode: StyleDictionary.ModeIdentifier = 'color';
export { expandedTokens as tokens };
export { expandedReferenceTokens as referenceTokens };
