// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { getCardsPerRow } from '../../../lib/components/cards/cards-layout-helper';

describe('getCardsPerRow', () => {
  test('uses the entry with the largest minWidth that fits the width', () => {
    const config = [{ cards: 1 }, { minWidth: 500, cards: 2 }, { minWidth: 1000, cards: 3 }];
    expect(getCardsPerRow(499, config)).toBe(1);
    expect(getCardsPerRow(500, config)).toBe(2);
    expect(getCardsPerRow(1000, config)).toBe(3);
  });

  test('shows one card per row when no entry fits the width', () => {
    expect(getCardsPerRow(100, [{ minWidth: 500, cards: 3 }])).toBe(1);
  });

  test('uses the default layout when the config is empty', () => {
    expect(getCardsPerRow(800, [])).toBe(2);
    expect(getCardsPerRow(2000, [])).toBe(6);
  });
});
