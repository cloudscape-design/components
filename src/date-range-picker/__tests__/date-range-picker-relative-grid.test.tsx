// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import * as React from 'react';
import { render, screen, within } from '@testing-library/react';

import { warnOnce } from '@cloudscape-design/component-toolkit/internal';

import '../../__a11y__/to-validate-a11y';
import DateRangePicker, { DateRangePickerProps } from '../../../lib/components/date-range-picker';
import createWrapper, { DateRangePickerWrapper } from '../../../lib/components/test-utils/dom';
import { KeyCode } from '../../internal/keycode';
import { i18nStrings } from './i18n-strings';
import { isValidRange } from './is-valid-range';

jest.mock('@cloudscape-design/component-toolkit/internal', () => ({
  ...jest.requireActual('@cloudscape-design/component-toolkit/internal'),
  warnOnce: jest.fn(),
}));
jest.mock('../../../lib/components/internal/hooks/use-mobile', () => ({
  useMobile: jest.fn().mockReturnValue(false),
}));
import { useMobile } from '../../../lib/components/internal/hooks/use-mobile';

const defaultProps: DateRangePickerProps = {
  locale: 'en-US',
  i18nStrings,
  value: null,
  ariaLabel: 'Date range picker',
  onChange: () => {},
  relativeOptionsLayout: 'grid',
  relativeOptions: [
    { key: 'previous-1-hour', amount: 1, unit: 'hour', type: 'relative' },
    { key: 'previous-5-minutes', amount: 5, unit: 'minute', type: 'relative' },
    { key: 'previous-6-hours', amount: 6, unit: 'hour', type: 'relative' },
    { key: 'previous-30-minutes', amount: 30, unit: 'minute', type: 'relative' },
    { key: 'previous-2-days', amount: 2, unit: 'day', type: 'relative' },
  ],
  isValidRange,
};

function renderDateRangePicker(props: Partial<DateRangePickerProps> = {}) {
  const { container } = render(<DateRangePicker {...defaultProps} {...props} />);
  const wrapper = createWrapper(container).findDateRangePicker()!;
  wrapper.findTrigger().click();
  return { container, wrapper, dropdown: wrapper.findDropdown()! };
}

type Dropdown = NonNullable<ReturnType<DateRangePickerWrapper['findDropdown']>>;

function getGridOptionLabels(dropdown: Dropdown) {
  return dropdown.findRelativeRangeGridOptions().map(option => option.getElement().parentElement!.textContent);
}

function getGridGroupSize(unitHeading: string) {
  return within(screen.getByRole('radiogroup')).getByText(unitHeading).nextElementSibling!.children.length;
}

function getCheckedStates(dropdown: Dropdown) {
  return dropdown.findRelativeRangeGridOptions().map(option => option.getElement().checked);
}

describe('Date range picker: relative options grid', () => {
  afterEach(() => {
    jest.mocked(warnOnce).mockReset();
  });

  test('groups the options by unit, from the smallest unit, keeping the given order inside each unit', () => {
    const { dropdown } = renderDateRangePicker();

    expect(getGridOptionLabels(dropdown)).toEqual(['5', '30', '1', '6', '2']);
    expect(getGridGroupSize('minutes')).toBe(2);
    expect(getGridGroupSize('hours')).toBe(2);
    expect(getGridGroupSize('days')).toBe(1);
  });

  test('exposes the options as radio buttons in a radio group named by the heading', () => {
    renderDateRangePicker();
    const radioGroup = screen.getByRole('radiogroup', { name: 'Choose a range' });
    expect(
      within(radioGroup)
        .getAllByRole('radio')
        .map(radio => radio.getAttribute('aria-label'))
    ).toEqual(['minute5', 'minute30', 'hour1', 'hour6', 'day2']);
  });
  describe('layout', () => {
    afterEach(() => {
      jest.mocked(useMobile).mockReturnValue(false);
    });
    test('shows the unit headings next to the options in wide viewports', () => {
      renderDateRangePicker();
      expect(screen.getByRole('radiogroup').className).not.toContain('options-grid-stacked');
    });
    test('shows the unit headings above the options in narrow viewports', () => {
      jest.mocked(useMobile).mockReturnValue(true);
      renderDateRangePicker();
      expect(screen.getByRole('radiogroup').className).toContain('options-grid-stacked');
    });
  });
  test('does not show the custom range option, and always shows the custom range fields', () => {
    const { dropdown } = renderDateRangePicker();

    expect(dropdown.findRelativeRangeRadioGroup()).toBeNull();
    expect(dropdown.findCustomRelativeRangeDuration()).not.toBeNull();
    expect(dropdown.findCustomRelativeRangeUnit()).not.toBeNull();
  });

  test('does not show the heading or the custom range description', () => {
    const { dropdown } = renderDateRangePicker();
    expect(dropdown.getElement().textContent).not.toContain('Choose a range');
    expect(dropdown.getElement().textContent).not.toContain('Set a custom range in the past');
  });
  test('is not affected by the custom range units', () => {
    const { dropdown } = renderDateRangePicker({ customRelativeRangeUnits: ['week'] });

    expect(getGridOptionLabels(dropdown)).toEqual(['5', '30', '1', '6', '2']);
  });

  test('finds an option by its amount and unit', () => {
    const { dropdown } = renderDateRangePicker();

    expect(dropdown.findRelativeRangeGridOptionByValue({ amount: 6, unit: 'hour' })!.getElement()).toBe(
      dropdown.findRelativeRangeGridOptions()[3].getElement()
    );
    expect(dropdown.findRelativeRangeGridOptionByValue({ amount: 6, unit: 'minute' })).toBeNull();
  });

  test('applies the selected option, and shows it in the custom range fields', () => {
    const onChange = jest.fn();
    const { dropdown } = renderDateRangePicker({ onChange: event => onChange(event.detail) });

    dropdown.findRelativeRangeGridOptions()[1].click();

    expect(dropdown.findCustomRelativeRangeDuration()!.findNativeInput().getElement()).toHaveValue(30);
    dropdown.findApplyButton().click();
    expect(onChange).toHaveBeenCalledWith({
      value: { type: 'relative', amount: 30, unit: 'minute', key: 'previous-30-minutes' },
    });
  });

  test('applies an option without key, and applies its value without key', () => {
    const onChange = jest.fn();
    const { dropdown } = renderDateRangePicker({
      onChange: event => onChange(event.detail),
      relativeOptions: [
        { amount: 5, unit: 'minute', type: 'relative' },
        { amount: 1, unit: 'hour', type: 'relative' },
      ],
    });
    dropdown.findRelativeRangeGridOptions()[1].click();
    expect(getCheckedStates(dropdown)).toEqual([false, true]);
    dropdown.findApplyButton().click();
    expect(onChange).toHaveBeenCalledWith({ value: { type: 'relative', amount: 1, unit: 'hour' } });
  });
  test('selects the option that matches the value', () => {
    const { dropdown } = renderDateRangePicker({
      value: { type: 'relative', amount: 6, unit: 'hour', key: 'previous-6-hours' },
    });

    expect(getCheckedStates(dropdown)).toEqual([false, false, false, true, false]);
    expect(dropdown.findCustomRelativeRangeDuration()!.findNativeInput().getElement()).toHaveValue(6);
  });

  test('does not select an option with a key when the value has no key', () => {
    const { dropdown } = renderDateRangePicker({ value: { type: 'relative', amount: 6, unit: 'hour' } });

    expect(getCheckedStates(dropdown)).toEqual([false, false, false, false, false]);
  });

  test('selects the option with the same amount and unit when neither has a key', () => {
    const { dropdown } = renderDateRangePicker({
      value: { type: 'relative', amount: 1, unit: 'hour' },
      relativeOptions: [
        { amount: 5, unit: 'minute', type: 'relative' },
        { amount: 1, unit: 'hour', type: 'relative' },
      ],
    });

    expect(getCheckedStates(dropdown)).toEqual([false, true]);
  });

  test('does not select an option without key when the value has a key', () => {
    const { dropdown } = renderDateRangePicker({
      value: { type: 'relative', amount: 1, unit: 'hour', key: 'other-key' },
      relativeOptions: [
        { amount: 5, unit: 'minute', type: 'relative' },
        { amount: 1, unit: 'hour', type: 'relative' },
      ],
    });

    expect(getCheckedStates(dropdown)).toEqual([false, false]);
  });

  test('does not select an option with another key when both have a key', () => {
    const { dropdown } = renderDateRangePicker({
      value: { type: 'relative', amount: 6, unit: 'hour', key: 'other-key' },
    });

    expect(getCheckedStates(dropdown)).toEqual([false, false, false, false, false]);
  });

  test('does not select any option when the value matches none', () => {
    const { dropdown } = renderDateRangePicker({ value: { type: 'relative', amount: 7, unit: 'hour' } });

    expect(getCheckedStates(dropdown)).toEqual([false, false, false, false, false]);
  });

  test('unselects the option and applies a value without key when editing the custom range', () => {
    const onChange = jest.fn();
    const { dropdown } = renderDateRangePicker({ onChange: event => onChange(event.detail) });

    dropdown.findRelativeRangeGridOptions()[2].click();
    dropdown.findCustomRelativeRangeDuration()!.setInputValue('7');

    expect(getCheckedStates(dropdown)).toEqual([false, false, false, false, false]);
    dropdown.findApplyButton().click();
    expect(onChange).toHaveBeenCalledWith({ value: { type: 'relative', amount: 7, unit: 'hour' } });
  });

  test('has no accessibility violations', async () => {
    const { container } = renderDateRangePicker();

    await expect(container).toValidateA11y();
  });

  describe('values per unit', () => {
    const getMinuteOptions = (amounts: number[]): DateRangePickerProps.RelativeOption[] =>
      amounts.map(amount => ({ amount, unit: 'minute', type: 'relative' }));

    test('does not warn with up to 10 distinct values for a unit', () => {
      renderDateRangePicker({ relativeOptions: getMinuteOptions([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) });

      expect(warnOnce).not.toHaveBeenCalled();
    });

    test('warns with more than 10 distinct values for a unit', () => {
      renderDateRangePicker({ relativeOptions: getMinuteOptions([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) });

      expect(warnOnce).toHaveBeenCalledWith(
        'DateRangePicker',
        'The relativeOptions with the grid layout have 11 distinct values for the unit "minute". The grid is designed for up to 10 values per unit.'
      );
    });

    test('does not count repeated values', () => {
      renderDateRangePicker({ relativeOptions: getMinuteOptions([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]) });

      expect(warnOnce).not.toHaveBeenCalled();
    });
  });

  describe('default options', () => {
    test('shows default options when there are no relative options', () => {
      const { dropdown } = renderDateRangePicker({ relativeOptions: undefined });

      expect(getGridOptionLabels(dropdown)).toEqual([
        ...['5', '10', '15', '30', '45'],
        ...['1', '2', '3', '6', '12'],
        ...['1', '2', '3', '7', '14'],
        ...['1', '2', '3', '4', '8'],
        ...['1', '2', '3', '6', '12'],
      ]);
      expect(getGridGroupSize('minutes')).toBe(5);
      expect(getGridGroupSize('hours')).toBe(5);
      expect(getGridGroupSize('days')).toBe(5);
      expect(getGridGroupSize('weeks')).toBe(5);
      expect(getGridGroupSize('months')).toBe(5);
    });

    test('shows no options, only the custom range fields, when the relative options are empty', () => {
      const { dropdown } = renderDateRangePicker({ relativeOptions: [], rangeSelectorMode: 'relative-only' });
      expect(dropdown.findRelativeRangeGridOptions()).toHaveLength(0);
      expect(dropdown.findCustomRelativeRangeDuration()).not.toBeNull();
    });
    test('shows only the days or longer units when there is no time', () => {
      const { dropdown } = renderDateRangePicker({ relativeOptions: undefined, dateOnly: true });

      expect(getGridGroupSize('days')).toBe(5);
      expect(getGridGroupSize('weeks')).toBe(5);
      expect(getGridGroupSize('months')).toBe(5);
      expect(dropdown.findRelativeRangeGridOptions()).toHaveLength(15);
    });

    test('shows only months with month granularity', () => {
      const { dropdown } = renderDateRangePicker({ relativeOptions: undefined, granularity: 'month' });

      expect(getGridOptionLabels(dropdown)).toEqual(['1', '2', '3', '6', '12']);
    });

    test('applies a default option without key', () => {
      const onChange = jest.fn();
      const { dropdown } = renderDateRangePicker({
        relativeOptions: undefined,
        onChange: event => onChange(event.detail),
      });

      dropdown.findRelativeRangeGridOptions()[3].click();
      dropdown.findApplyButton().click();

      expect(onChange).toHaveBeenCalledWith({
        value: { type: 'relative', amount: 30, unit: 'minute' },
      });
    });

    test('selects the default option with the same amount and unit as the value', () => {
      const { dropdown } = renderDateRangePicker({
        relativeOptions: undefined,
        value: { type: 'relative', amount: 30, unit: 'minute' },
      });

      expect(dropdown.findRelativeRangeGridOptionByValue({ amount: 30, unit: 'minute' })!.getElement().checked).toBe(
        true
      );
      expect(dropdown.findRelativeRangeGridOptionByValue({ amount: 5, unit: 'minute' })!.getElement().checked).toBe(
        false
      );
    });

    test('does not show default options in the default layout', () => {
      const { dropdown } = renderDateRangePicker({ relativeOptions: undefined, relativeOptionsLayout: 'default' });

      expect(dropdown.findRelativeRangeGridOptions()).toHaveLength(0);
    });
  });

  describe('keyboard navigation', () => {
    // The options are displayed in 3 rows: [5, 30], [1, 6] and [2].
    function getOptions(dropdown: Dropdown) {
      return dropdown.findRelativeRangeGridOptions();
    }

    function getFocusedIndex(dropdown: Dropdown) {
      return getOptions(dropdown).findIndex(option => option.getElement() === document.activeElement);
    }

    function focusAndPress(dropdown: Dropdown, from: number, key: KeyCode, ctrlKey = false) {
      const option = getOptions(dropdown)[from];
      option.focus();
      option.keydown({ keyCode: key, ctrlKey });
      return getFocusedIndex(dropdown);
    }

    test.each([
      { from: 0, key: KeyCode.right, expected: 1 },
      { from: 1, key: KeyCode.right, expected: 1 },
      { from: 1, key: KeyCode.left, expected: 0 },
      { from: 0, key: KeyCode.left, expected: 0 },
      { from: 2, key: KeyCode.right, expected: 3 },
    ])('moves focus in the row with the arrow keys: key $key from option $from', ({ from, key, expected }) => {
      const { dropdown } = renderDateRangePicker();

      expect(focusAndPress(dropdown, from, key)).toBe(expected);
    });

    test.each([
      { from: 0, key: KeyCode.down, expected: 2 },
      { from: 1, key: KeyCode.down, expected: 3 },
      { from: 3, key: KeyCode.down, expected: 4 },
      { from: 4, key: KeyCode.down, expected: 4 },
      { from: 3, key: KeyCode.up, expected: 1 },
      { from: 4, key: KeyCode.up, expected: 2 },
      { from: 0, key: KeyCode.up, expected: 0 },
    ])('moves focus between rows with the arrow keys: key $key from option $from', ({ from, key, expected }) => {
      const { dropdown } = renderDateRangePicker();

      expect(focusAndPress(dropdown, from, key)).toBe(expected);
    });

    test.each([
      { from: 3, key: KeyCode.home, ctrlKey: false, expected: 2 },
      { from: 2, key: KeyCode.end, ctrlKey: false, expected: 3 },
      { from: 3, key: KeyCode.home, ctrlKey: true, expected: 0 },
      { from: 0, key: KeyCode.end, ctrlKey: true, expected: 4 },
    ])('moves focus to the edges with Home and End: key $key, ctrl $ctrlKey, from option $from', args => {
      const { dropdown } = renderDateRangePicker();

      expect(focusAndPress(dropdown, args.from, args.key, args.ctrlKey)).toBe(args.expected);
    });

    test('does not select the options when moving focus', () => {
      const { dropdown } = renderDateRangePicker();

      focusAndPress(dropdown, 0, KeyCode.right);
      focusAndPress(dropdown, 1, KeyCode.down);

      expect(getCheckedStates(dropdown)).toEqual([false, false, false, false, false]);
    });

    test('has a single tab stop, which is the first option by default', () => {
      const { dropdown } = renderDateRangePicker();

      expect(getOptions(dropdown).map(option => option.getElement().tabIndex)).toEqual([0, -1, -1, -1, -1]);
    });

    test('has a single tab stop, which is the selected option', () => {
      const { dropdown } = renderDateRangePicker({
        value: { type: 'relative', amount: 6, unit: 'hour', key: 'previous-6-hours' },
      });

      expect(getOptions(dropdown).map(option => option.getElement().tabIndex)).toEqual([-1, -1, -1, 0, -1]);
    });

    test('moves the tab stop to the focused option', () => {
      const { dropdown } = renderDateRangePicker();

      focusAndPress(dropdown, 0, KeyCode.down);

      expect(getOptions(dropdown).map(option => option.getElement().tabIndex)).toEqual([-1, -1, 0, -1, -1]);
    });
  });
});
