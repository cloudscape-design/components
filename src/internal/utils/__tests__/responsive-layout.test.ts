// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { getLayoutForWidth } from '../responsive-layout';

interface Layout {
  minWidth?: number;
  value: string;
}

describe('getLayoutForWidth', () => {
  const config: Layout[] = [{ minWidth: 600, value: 'medium' }, { value: 'small' }, { minWidth: 1200, value: 'large' }];

  test('returns the entry with the largest minWidth that fits the width', () => {
    expect(getLayoutForWidth(599, config)?.value).toBe('small');
    expect(getLayoutForWidth(600, config)?.value).toBe('medium');
    expect(getLayoutForWidth(1199, config)?.value).toBe('medium');
    expect(getLayoutForWidth(1200, config)?.value).toBe('large');
  });

  test('an entry without minWidth fits every width', () => {
    expect(getLayoutForWidth<Layout>(0, [{ value: 'only' }])?.value).toBe('only');
  });

  test('returns undefined when no entry fits or the config is empty', () => {
    expect(getLayoutForWidth<Layout>(100, [{ minWidth: 500, value: 'wide' }])).toBeUndefined();
    expect(getLayoutForWidth<Layout>(100, [])).toBeUndefined();
  });

  test('does not change the order of the config it is given', () => {
    const original = [...config];
    getLayoutForWidth(700, config);
    expect(config).toEqual(original);
  });
});
