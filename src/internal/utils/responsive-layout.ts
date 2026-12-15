// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

/**
 * Returns the layout entry for the given width: the entry with the largest `minWidth` that fits.
 * An entry without `minWidth` fits every width. Used by Cards `cardsPerRow` and Carousel `itemsPerPage`.
 */
export function getLayoutForWidth<T extends { minWidth?: number }>(
  width: number,
  config: ReadonlyArray<T>
): T | undefined {
  return config
    .slice()
    .sort((a, b) => (b.minWidth || 0) - (a.minWidth || 0))
    .find(layout => width >= (layout.minWidth || 0));
}
