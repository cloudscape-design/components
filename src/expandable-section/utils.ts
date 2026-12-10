// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { ExpandableSectionProps } from './interfaces';
import { InternalVariant } from './internal-interfaces';

const variantIsOneOf = (variant: InternalVariant, oneOf: InternalVariant[]) => oneOf.includes(variant);

export function variantSupportsDescription(variant: InternalVariant) {
  return variantIsOneOf(variant, ['container', 'default', 'footer', 'inline']);
}

export function variantSupportsActions(variant: InternalVariant) {
  return variantIsOneOf(variant, ['container', 'compact', 'default', 'inline']);
}

export function variantSupportsHeaderSecondaryContent(variant: InternalVariant) {
  return variantIsOneOf(variant, ['container', 'default']);
}

export function variantSupportsInfoLink(variant: InternalVariant) {
  return variantIsOneOf(variant, ['container', 'compact']);
}

export function getHeaderDivider(
  variant: InternalVariant,
  showHeaderDivider: ExpandableSectionProps.ShowHeaderDivider = 'auto',
  hasActions: boolean
): { expanded: boolean; collapsed: boolean } {
  if (variantIsOneOf(variant, ['default', 'inline'])) {
    switch (showHeaderDivider) {
      case 'auto':
        return { expanded: true, collapsed: hasActions };
      case 'always':
        return { expanded: true, collapsed: true };
      default:
        return { expanded: showHeaderDivider, collapsed: false };
    }
  }
  if (variant === 'container') {
    return { expanded: showHeaderDivider === true || showHeaderDivider === 'always', collapsed: false };
  }
  return { expanded: false, collapsed: false };
}
