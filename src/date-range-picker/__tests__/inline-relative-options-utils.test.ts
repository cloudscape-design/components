// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { DateRangePickerProps } from '../../../lib/components/date-range-picker';
import {
  getOptionValue,
  getVisibleOptions,
  isOptionSelected,
} from '../../../lib/components/date-range-picker/inline-relative-options/utils';

describe('isOptionSelected', () => {
  const option: DateRangePickerProps.InlineRelativeOption = { key: 'one-hour', amount: 1, unit: 'hour' };

  test('matches by key when both the option and the value have one', () => {
    expect(isOptionSelected(option, { type: 'relative', key: 'one-hour', amount: 60, unit: 'minute' })).toBe(true);
    expect(isOptionSelected(option, { type: 'relative', key: 'other', amount: 1, unit: 'hour' })).toBe(false);
  });

  test('matches by amount and unit when the value has no key', () => {
    expect(isOptionSelected(option, { type: 'relative', amount: 1, unit: 'hour' })).toBe(true);
    expect(isOptionSelected(option, { type: 'relative', amount: 2, unit: 'hour' })).toBe(false);
    expect(isOptionSelected(option, { type: 'relative', amount: 1, unit: 'day' })).toBe(false);
  });

  test('matches by amount and unit when the option has no key', () => {
    expect(
      isOptionSelected({ amount: 1, unit: 'hour' }, { type: 'relative', key: 'one-hour', amount: 1, unit: 'hour' })
    ).toBe(true);
  });

  test('does not match absolute or empty values', () => {
    expect(isOptionSelected(option, null)).toBe(false);
    expect(isOptionSelected(option, { type: 'absolute', startDate: '2024-01-01', endDate: '2024-01-02' })).toBe(false);
  });
});

describe('getOptionValue', () => {
  test('includes the key only when the option has one', () => {
    expect(getOptionValue({ key: 'one-hour', amount: 1, unit: 'hour', priority: 2 })).toEqual({
      type: 'relative',
      key: 'one-hour',
      amount: 1,
      unit: 'hour',
    });
    expect(getOptionValue({ amount: 1, unit: 'hour' })).toEqual({ type: 'relative', amount: 1, unit: 'hour' });
  });
});

describe('getVisibleOptions', () => {
  // Five options of width 40, in a box with 4 of extra width, followed by a trigger of width 100.
  const measurements = { optionWidths: [40, 40, 40, 40, 40], extraWidth: 4, triggerWidth: 100 };
  const priorities = [0, 0, 1, 1, 2];
  const getVisible = (args: Partial<Parameters<typeof getVisibleOptions>[0]>) =>
    getVisibleOptions({
      priorities,
      selectedIndex: -1,
      measurements,
      availableWidth: null,
      collapsibleTrigger: false,
      ...args,
    });

  test('shows all the options until the widths are known', () => {
    expect(getVisible({ availableWidth: 10, collapsibleTrigger: true, measurements: null })).toEqual({
      indexes: [0, 1, 2, 3, 4],
      triggerCollapsed: false,
    });
    expect(getVisible({ availableWidth: null, collapsibleTrigger: true })).toEqual({
      indexes: [0, 1, 2, 3, 4],
      triggerCollapsed: false,
    });
  });

  test.each([
    { availableWidth: 304, expected: [0, 1, 2, 3, 4] },
    { availableWidth: 303, expected: [0, 1, 2, 3, 4] },
    { availableWidth: 262, expected: [2, 3, 4] },
    { availableWidth: 224, expected: [2, 3, 4] },
    { availableWidth: 200, expected: [4] },
    { availableWidth: 144, expected: [4] },
  ])(
    'hides the groups with the lowest priority first, with $availableWidth available',
    ({ availableWidth, expected }) => {
      expect(getVisible({ availableWidth })).toEqual({ indexes: expected, triggerCollapsed: false });
    }
  );

  test('shows the options of the same priority together, in their original order', () => {
    expect(
      getVisible({
        priorities: [1, 0, 1, 0],
        measurements: { optionWidths: [40, 40, 40, 40], extraWidth: 0, triggerWidth: 100 },
        availableWidth: 200,
      }).indexes
    ).toEqual([0, 2]);
  });

  test('always shows the group of the selected option, dropping the other groups when they do not fit', () => {
    expect(getVisible({ availableWidth: 200, selectedIndex: 0 }).indexes).toEqual([0, 1]);
    expect(getVisible({ availableWidth: 224, selectedIndex: 0 }).indexes).toEqual([0, 1, 4]);
  });

  test('shows only the selected option when its group does not fit', () => {
    expect(getVisible({ availableWidth: 150, selectedIndex: 0 })).toEqual({ indexes: [0], triggerCollapsed: false });
    expect(getVisible({ availableWidth: 150, selectedIndex: 3 })).toEqual({ indexes: [3], triggerCollapsed: false });
  });

  test('shows only the first option of the group with the highest priority when none is selected and the group does not fit', () => {
    expect(
      getVisible({
        priorities: [0, 1, 1, 0],
        measurements: { optionWidths: [40, 40, 40, 40], extraWidth: 4, triggerWidth: 100 },
        availableWidth: 160,
      })
    ).toEqual({ indexes: [1], triggerCollapsed: false });
  });

  test('collapses the trigger only when a single option does not fit', () => {
    expect(getVisible({ availableWidth: 144, collapsibleTrigger: true }).triggerCollapsed).toBe(false);
    expect(getVisible({ availableWidth: 142, collapsibleTrigger: true })).toEqual({
      indexes: [4],
      triggerCollapsed: true,
    });
    expect(getVisible({ availableWidth: 50, selectedIndex: 0, collapsibleTrigger: true })).toEqual({
      indexes: [0],
      triggerCollapsed: true,
    });
  });

  test('does not collapse a trigger that is not collapsible', () => {
    expect(getVisible({ availableWidth: 50, selectedIndex: 0, collapsibleTrigger: false })).toEqual({
      indexes: [0],
      triggerCollapsed: false,
    });
  });
});
