// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import * as React from 'react';
import { act, render, screen } from '@testing-library/react';

import { warnOnce } from '@cloudscape-design/component-toolkit/internal';

import '../../__a11y__/to-validate-a11y';
import DateRangePicker, { DateRangePickerProps } from '../../../lib/components/date-range-picker';
import FormField from '../../../lib/components/form-field';
import createWrapper from '../../../lib/components/test-utils/dom';
import { KeyCode } from '../../internal/keycode';
import { changeMode } from './change-mode';
import { i18nStrings as baseI18nStrings } from './i18n-strings';
import { isValidRange } from './is-valid-range';

let mockAvailableWidth: number | null = null;

jest.mock('@cloudscape-design/component-toolkit/internal', () => ({
  ...jest.requireActual('@cloudscape-design/component-toolkit/internal'),
  warnOnce: jest.fn(),
}));
jest.mock('@cloudscape-design/component-toolkit', () => ({
  ...jest.requireActual('@cloudscape-design/component-toolkit'),
  useContainerQuery: () => [mockAvailableWidth, jest.fn()],
}));

const i18nStrings: DateRangePickerProps.I18nStrings = {
  ...baseI18nStrings,
  formatRelativeRange: range => `Last ${range.amount} ${range.unit}${range.amount === 1 ? '' : 's'}`,
  formatRelativeRangeInline: range => `${range.amount}${range.unit[0]}`,
  formatRelativeRangeShort: range => `Last ${range.amount}${range.unit[0]}`,
  customRelativeRangeTriggerLabel: 'Custom',
  inlineRelativeOptionsLabel: 'Quick ranges',
};

const defaultProps: DateRangePickerProps = {
  locale: 'en-US',
  i18nStrings,
  value: null,
  ariaLabel: 'Date range picker',
  onChange: () => {},
  relativeOptions: [{ key: 'one-hour', amount: 1, unit: 'hour', type: 'relative' }],
  inlineRelativeOptions: [
    { key: 'five-minutes', amount: 5, unit: 'minute' },
    { key: 'one-hour', amount: 1, unit: 'hour' },
    { key: 'one-day', amount: 1, unit: 'day' },
  ],
  isValidRange,
};

function renderDateRangePicker(props: Partial<DateRangePickerProps> = {}) {
  const { container } = render(<DateRangePicker {...defaultProps} {...props} />);
  const wrapper = createWrapper(container).findDateRangePicker()!;
  return { container, wrapper };
}

function getOptionTexts(wrapper: ReturnType<typeof renderDateRangePicker>['wrapper']) {
  return wrapper.findInlineRelativeOptions().map(option => option.getElement().textContent);
}

beforeEach(() => {
  mockAvailableWidth = null;
  (warnOnce as jest.Mock).mockReset();
});

describe('Date range picker: inline relative options', () => {
  test('displays the options in the given order, with their short text and accessible name', () => {
    const { wrapper } = renderDateRangePicker();

    expect(getOptionTexts(wrapper)).toEqual(['5m', '1h', '1d']);
    expect(wrapper.findInlineRelativeOptions().map(option => option.getElement().getAttribute('aria-label'))).toEqual([
      'Last 5 minutes',
      'Last 1 hour',
      'Last 1 day',
    ]);
  });

  test('passes the key of the options to the formatting functions', () => {
    const { wrapper } = renderDateRangePicker({
      i18nStrings: {
        ...i18nStrings,
        formatRelativeRange: range => `Long ${range.key}`,
        formatRelativeRangeInline: range => `Short ${range.key}`,
      },
    });
    expect(getOptionTexts(wrapper)).toEqual(['Short five-minutes', 'Short one-hour', 'Short one-day']);
    expect(wrapper.findInlineRelativeOptions().map(option => option.getElement().getAttribute('aria-label'))).toEqual([
      'Long five-minutes',
      'Long one-hour',
      'Long one-day',
    ]);
  });
  test('exposes the options and the trigger in a toolbar, with the pressed state of the options', () => {
    const { wrapper } = renderDateRangePicker({
      value: { type: 'relative', key: 'one-hour', amount: 1, unit: 'hour' },
    });
    const toolbar = screen.getByRole('toolbar', { name: 'Quick ranges' });
    const options = wrapper.findInlineRelativeOptions();
    expect(options).toHaveLength(3);
    options.forEach(option => expect(toolbar).toContainElement(option.getElement()));
    expect(toolbar).toContainElement(wrapper.findTrigger().getElement());
    expect(options.map(option => option.getElement().getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
  });
  describe('labelling with a form field', () => {
    function renderInFormField(props: Partial<DateRangePickerProps> = {}) {
      const { container } = render(
        <FormField label="Time range">
          <DateRangePicker {...defaultProps} {...props} />
        </FormField>
      );
      return { container, wrapper: createWrapper(container).findDateRangePicker()! };
    }
    test('labels the whole component and not the trigger when there are inline options', () => {
      const { wrapper } = renderInFormField();
      const group = screen.getByRole('group', { name: 'Time range Date range picker' });
      expect(wrapper.getElement()).toContainElement(group);
      expect(group).toContainElement(wrapper.findTrigger().getElement());
      expect(wrapper.findTrigger().getElement().id).toBe('');
      expect(wrapper.findTrigger().getElement()).toHaveAccessibleName('Custom');
    });
    test('keeps the id of the component and sets the id of the form field control on the group', () => {
      const { container } = render(
        <FormField label="Time range">
          <DateRangePicker {...defaultProps} id="range" />
        </FormField>
      );
      const wrapper = createWrapper(container).findDateRangePicker()!;
      expect(wrapper.getElement().id).toBe('range');
      expect(screen.getByRole('group', { name: 'Time range Date range picker' }).id).not.toBe('');
    });
    test('marks the group as invalid when the component is invalid', () => {
      renderInFormField({ invalid: true });
      expect(screen.getByRole('group', { name: 'Time range Date range picker' })).toHaveAttribute(
        'aria-invalid',
        'true'
      );
    });
    test('does not mark the group as invalid when the component is valid', () => {
      renderInFormField();
      expect(screen.getByRole('group', { name: 'Time range Date range picker' })).not.toHaveAttribute('aria-invalid');
    });
    test('does not open the dropdown when clicking the label', () => {
      const { wrapper } = renderInFormField();
      screen.getByText('Time range').click();
      expect(wrapper.findDropdown()).toBeNull();
    });
    test('labels the trigger as without inline options when the options are hidden by an absolute range', () => {
      const { wrapper } = renderInFormField({
        value: { type: 'absolute', startDate: '2024-01-01T00:00:00', endDate: '2024-01-02T00:00:00' },
      });
      expect(screen.queryByRole('group', { name: 'Time range Date range picker' })).toBeNull();
      expect(wrapper.findTrigger().getElement().id).not.toBe('');
      expect(wrapper.findTrigger().getElement()).toHaveAccessibleName(
        expect.stringContaining('Time range Date range picker')
      );
      screen.getByText('Time range').click();
      expect(wrapper.findDropdown()).not.toBeNull();
    });
    test('labels the trigger when there are no inline options', () => {
      const { wrapper } = renderInFormField({ inlineRelativeOptions: [] });
      expect(wrapper.findTrigger().getElement()).toHaveAccessibleName('Time range Date range picker');
      expect(screen.queryByRole('group', { name: 'Time range Date range picker' })).toBeNull();
    });
    test('has no accessibility violations', async () => {
      const { container } = renderInFormField();
      await expect(container).toValidateA11y();
    });
    test('has no accessibility violations when invalid', async () => {
      const { container } = renderInFormField({ invalid: true });
      await expect(container).toValidateA11y();
    });
  });
  describe('focus when the value switches between absolute and relative', () => {
    function ControlledDateRangePicker({ initialValue }: { initialValue: DateRangePickerProps.Value | null }) {
      const [value, setValue] = React.useState(initialValue);
      return (
        <DateRangePicker
          {...defaultProps}
          dateOnly={true}
          value={value}
          onChange={event => setValue(event.detail.value)}
        />
      );
    }
    function renderControlled(initialValue: DateRangePickerProps.Value | null) {
      const { container } = render(<ControlledDateRangePicker initialValue={initialValue} />);
      return createWrapper(container).findDateRangePicker()!;
    }
    test('focuses the new trigger after applying an absolute range', () => {
      const wrapper = renderControlled(null);
      wrapper.findTrigger().click();
      changeMode(wrapper, 'absolute');
      act(() => wrapper.findDropdown()!.findStartDateInput()!.setInputValue('2024/01/01'));
      act(() => wrapper.findDropdown()!.findEndDateInput()!.setInputValue('2024/01/02'));
      act(() => wrapper.findDropdown()!.findApplyButton().click());
      expect(wrapper.findInlineRelativeOptions()).toHaveLength(0);
      expect(document.activeElement).toBe(wrapper.findTrigger().getElement());
    });
    test('focuses the new trigger after applying a relative range', () => {
      const wrapper = renderControlled({ type: 'absolute', startDate: '2024-01-01', endDate: '2024-01-02' });
      wrapper.findTrigger().click();
      changeMode(wrapper, 'relative');
      act(() => wrapper.findDropdown()!.findRelativeRangeRadioGroup()!.findInputByValue('one-hour')!.click());
      act(() => wrapper.findDropdown()!.findApplyButton().click());
      expect(wrapper.findInlineRelativeOptions()).toHaveLength(3);
      expect(document.activeElement).toBe(wrapper.findTrigger().getElement());
    });
  });
  describe('missing i18n strings', () => {
    const warnings: Array<[keyof DateRangePickerProps.I18nStrings, string]> = [
      [
        'formatRelativeRangeInline',
        'A function for i18nStrings.formatRelativeRangeInline was not provided. Inline relative options will not be correctly rendered.',
      ],
      [
        'formatRelativeRangeShort',
        'A function for i18nStrings.formatRelativeRangeShort was not provided. Relative ranges will not be correctly rendered in the trigger when inline relative options are used.',
      ],
      [
        'customRelativeRangeTriggerLabel',
        'A string for i18nStrings.customRelativeRangeTriggerLabel was not provided. The trigger will not be correctly rendered when inline relative options are used.',
      ],
    ];
    test.each(warnings)('warns when %s is not provided', (name, message) => {
      renderDateRangePicker({ i18nStrings: { ...i18nStrings, [name]: undefined } });
      expect(warnOnce).toHaveBeenCalledTimes(1);
      expect(warnOnce).toHaveBeenCalledWith('DateRangePicker', message);
    });
    test('warns when an inline option is rejected by isValidRange', () => {
      renderDateRangePicker({
        isValidRange: range =>
          range?.type === 'relative' && range.amount > 1
            ? { valid: false, errorMessage: 'The amount must be 1.' }
            : { valid: true },
      });
      expect(warnOnce).toHaveBeenCalledTimes(1);
      expect(warnOnce).toHaveBeenCalledWith(
        'DateRangePicker',
        'The inline relative option "5 minute" is rejected by `isValidRange` with the message "The amount must be 1.". Inline relative options are applied without validation, so they must be valid.'
      );
    });
    test('does not warn when all the strings are provided', () => {
      renderDateRangePicker();
      expect(warnOnce).not.toHaveBeenCalled();
    });
    test('does not warn about the strings of the inline options when there are no inline options', () => {
      renderDateRangePicker({
        inlineRelativeOptions: [],
        i18nStrings: {
          ...i18nStrings,
          formatRelativeRangeInline: undefined,
          formatRelativeRangeShort: undefined,
          customRelativeRangeTriggerLabel: undefined,
        },
      });
      expect(warnOnce).not.toHaveBeenCalled();
    });
  });
  test('does not display options when there are none, or when only absolute ranges are supported', () => {
    expect(renderDateRangePicker({ inlineRelativeOptions: [] }).wrapper.findInlineRelativeOptions()).toHaveLength(0);
    expect(
      renderDateRangePicker({ rangeSelectorMode: 'absolute-only' }).wrapper.findInlineRelativeOptions()
    ).toHaveLength(0);
  });

  test('applies an option immediately, with its key', () => {
    const onChange = jest.fn();
    const { wrapper } = renderDateRangePicker({ onChange: event => onChange(event.detail) });

    wrapper.findInlineRelativeOptions()[1].click();

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ value: { type: 'relative', key: 'one-hour', amount: 1, unit: 'hour' } });
    expect(wrapper.findDropdown()).toBeNull();
  });

  test('applies an option without key without adding one', () => {
    const onChange = jest.fn();
    const { wrapper } = renderDateRangePicker({
      inlineRelativeOptions: [{ amount: 1, unit: 'hour' }],
      onChange: event => onChange(event.detail),
    });

    wrapper.findInlineRelativeOptions()[0].click();

    expect(onChange).toHaveBeenCalledWith({ value: { type: 'relative', amount: 1, unit: 'hour' } });
  });

  test('closes the dropdown and focuses the option when selecting an option while the dropdown is open', () => {
    const { wrapper } = renderDateRangePicker();
    wrapper.openDropdown();
    expect(wrapper.findDropdown()).not.toBeNull();
    wrapper.findInlineRelativeOptions()[0].click();
    expect(wrapper.findDropdown()).toBeNull();
    expect(document.activeElement).toBe(wrapper.findInlineRelativeOptions()[0].getElement());
  });
  test('keeps the focus on the option when selecting an option while the dropdown is closed', () => {
    const { wrapper } = renderDateRangePicker();
    const option = wrapper.findInlineRelativeOptions()[0].getElement();
    option.focus();
    wrapper.findInlineRelativeOptions()[0].click();
    expect(document.activeElement).toBe(option);
  });
  test('closes the dropdown when clicking the trigger while it is open', () => {
    const { wrapper } = renderDateRangePicker();
    wrapper.findTrigger().click();
    expect(wrapper.findDropdown()).not.toBeNull();
    wrapper.findTrigger().click();
    expect(wrapper.findDropdown()).toBeNull();
  });
  test('keeps the dropdown open when clicking the trigger while it is open and there are no inline options', () => {
    const { wrapper } = renderDateRangePicker({ inlineRelativeOptions: [] });
    wrapper.findTrigger().click();
    wrapper.findTrigger().click();
    expect(wrapper.findDropdown()).not.toBeNull();
  });
  test('opens the dropdown with the test util only when it is closed', () => {
    const { wrapper } = renderDateRangePicker();
    wrapper.openDropdown();
    expect(wrapper.findDropdown()).not.toBeNull();
    wrapper.openDropdown();
    expect(wrapper.findDropdown()).not.toBeNull();
  });
  test('opens the dropdown with the test util when there are no inline options', () => {
    const { wrapper } = renderDateRangePicker({ inlineRelativeOptions: [] });
    wrapper.openDropdown();
    wrapper.openDropdown();
    expect(wrapper.findDropdown()).not.toBeNull();
  });
  test('opens the dropdown with the test util when the dropdown of another component is open', () => {
    const { container } = render(
      <>
        <DateRangePicker {...defaultProps} expandToViewport={true} />
        <DateRangePicker {...defaultProps} expandToViewport={true} />
      </>
    );
    const [first, second] = createWrapper(container).findAllDateRangePickers();
    const isOpen = (wrapper: typeof second) =>
      Array.from(document.querySelectorAll('[data-awsui-referrer-id]')).some(portal =>
        wrapper.getElement().contains(document.getElementById(portal.getAttribute('data-awsui-referrer-id')!))
      );
    first.openDropdown({ expandToViewport: true });
    second.openDropdown({ expandToViewport: true });
    expect(isOpen(second)).toBe(true);
    second.openDropdown({ expandToViewport: true });
    expect(isOpen(second)).toBe(true);
  });
  test('shows the option matching the value as selected, and "Custom" in the trigger', () => {
    const { wrapper } = renderDateRangePicker({
      value: { type: 'relative', key: 'one-hour', amount: 1, unit: 'hour' },
    });

    expect(wrapper.findSelectedInlineRelativeOption()!.getElement().textContent).toBe('1h');
    expect(wrapper.findTrigger().getElement().textContent).toBe('Custom');
  });

  test('matches a value without key by amount and unit', () => {
    const { wrapper } = renderDateRangePicker({ value: { type: 'relative', amount: 1, unit: 'day' } });

    expect(wrapper.findSelectedInlineRelativeOption()!.getElement().textContent).toBe('1d');
  });

  test('shows "Last" with the short range in the trigger when no option matches the value', () => {
    const { wrapper } = renderDateRangePicker({ value: { type: 'relative', amount: 7, unit: 'day' } });

    expect(wrapper.findSelectedInlineRelativeOption()).toBeNull();
    expect(getOptionTexts(wrapper)).toEqual(['5m', '1h', '1d']);
    expect(wrapper.findTrigger().getElement().textContent).toBe('Last 7d');
  });

  test('shows "Custom" in the trigger when there is no value, also when there is a placeholder', () => {
    expect(renderDateRangePicker().wrapper.findTrigger().getElement().textContent).toBe('Custom');
    expect(renderDateRangePicker({ placeholder: 'Pick a range' }).wrapper.findTrigger().getElement().textContent).toBe(
      'Custom'
    );
  });

  test('hides the options and shows the range in the trigger when the value is absolute', () => {
    const { wrapper } = renderDateRangePicker({
      value: { type: 'absolute', startDate: '2024-01-01T00:00:00+00:00', endDate: '2024-01-02T00:00:00+00:00' },
    });

    expect(wrapper.findInlineRelativeOptions()).toHaveLength(0);
    expect(wrapper.findTrigger().getElement().textContent).toBe('2024-01-01T00:00:00Z — 2024-01-02T00:00:00Z');
  });

  test('disables the options when the component is disabled', () => {
    const { wrapper } = renderDateRangePicker({ disabled: true });

    expect(wrapper.findInlineRelativeOptions().map(option => option.getElement().disabled)).toEqual([true, true, true]);
  });

  test('does not apply options when the component is read-only', () => {
    const onChange = jest.fn();
    const { wrapper } = renderDateRangePicker({ readOnly: true, onChange });

    wrapper.findInlineRelativeOptions()[0].click();

    expect(onChange).not.toHaveBeenCalled();
  });

  test('has no accessibility violations', async () => {
    const { container, wrapper } = renderDateRangePicker({
      value: { type: 'relative', key: 'one-hour', amount: 1, unit: 'hour' },
    });
    await expect(container).toValidateA11y();
    wrapper.openDropdown();
    await expect(container).toValidateA11y();
  });

  describe('keyboard navigation', () => {
    // The trigger is the last item, after the options.
    function getItems(wrapper: ReturnType<typeof renderDateRangePicker>['wrapper']) {
      return [...wrapper.findInlineRelativeOptions(), wrapper.findTrigger()];
    }
    function pressKey(wrapper: ReturnType<typeof renderDateRangePicker>['wrapper'], from: number, keyCode: number) {
      const items = getItems(wrapper);
      items[from].focus();
      items[from].keydown(keyCode);
      return items.findIndex(item => item.getElement() === document.activeElement);
    }
    test.each([
      { from: 0, keyCode: KeyCode.right, expected: 1 },
      { from: 1, keyCode: KeyCode.left, expected: 0 },
      { from: 2, keyCode: KeyCode.right, expected: 3 },
      { from: 3, keyCode: KeyCode.left, expected: 2 },
      { from: 3, keyCode: KeyCode.right, expected: 0 },
      { from: 0, keyCode: KeyCode.left, expected: 3 },
      { from: 1, keyCode: KeyCode.home, expected: 0 },
      { from: 1, keyCode: KeyCode.end, expected: 3 },
    ])(
      'moves focus between the options and the trigger: key $keyCode from item $from',
      ({ from, keyCode, expected }) => {
        const { wrapper } = renderDateRangePicker();
        expect(pressKey(wrapper, from, keyCode)).toBe(expected);
      }
    );
    test('does not change the selection when moving focus', () => {
      const onChange = jest.fn();
      const { wrapper } = renderDateRangePicker({ onChange });
      pressKey(wrapper, 0, KeyCode.right);
      expect(onChange).not.toHaveBeenCalled();
      expect(wrapper.findSelectedInlineRelativeOption()).toBeNull();
    });
    test('has a single tab stop, which is the first option by default', () => {
      const { wrapper } = renderDateRangePicker();
      expect(getItems(wrapper).map(item => item.getElement().tabIndex)).toEqual([0, -1, -1, -1]);
    });
    test('moves the tab stop to the focused option', () => {
      const { wrapper } = renderDateRangePicker();
      pressKey(wrapper, 0, KeyCode.right);
      expect(getItems(wrapper).map(item => item.getElement().tabIndex)).toEqual([-1, 0, -1, -1]);
    });
    test('moves the tab stop to the trigger when it is focused', () => {
      const { wrapper } = renderDateRangePicker();
      pressKey(wrapper, 2, KeyCode.right);
      expect(getItems(wrapper).map(item => item.getElement().tabIndex)).toEqual([-1, -1, -1, 0]);
    });
    test('opens the dropdown from the trigger reached with the arrow keys', () => {
      const { wrapper } = renderDateRangePicker();
      pressKey(wrapper, 2, KeyCode.right);
      wrapper.findTrigger().click();
      expect(wrapper.findDropdown()).not.toBeNull();
    });
  });
  describe('with limited space', () => {
    // The options are 40px wide, the container has 4px extra, and the trigger is 100px wide.
    const options: DateRangePickerProps.InlineRelativeOption[] = [
      { key: 'five-minutes', amount: 5, unit: 'minute' },
      { key: 'thirty-minutes', amount: 30, unit: 'minute' },
      { key: 'one-hour', amount: 1, unit: 'hour', priority: 1 },
      { key: 'one-day', amount: 1, unit: 'day', priority: 1 },
      { key: 'one-week', amount: 1, unit: 'week', priority: 2 },
    ];

    beforeEach(() => {
      jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const measure = this.getAttribute('data-awsui-inline-options-measure');
        const optionsCount = this.firstElementChild?.children.length ?? 0;
        const width = measure === 'trigger' ? 100 : measure === 'container' ? 4 + 40 * optionsCount + 100 : 40;
        return { width } as DOMRect;
      });
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    test.each([
      { availableWidth: 304, expected: ['5m', '30m', '1h', '1d', '1w'] },
      { availableWidth: 262, expected: ['1h', '1d', '1w'] },
      { availableWidth: 100, expected: ['1w'] },
    ])('shows $expected when $availableWidth px are available', ({ availableWidth, expected }) => {
      mockAvailableWidth = availableWidth;
      const { wrapper } = renderDateRangePicker({ inlineRelativeOptions: options });

      expect(getOptionTexts(wrapper)).toEqual(expected);
    });

    const getCollapsedText = (wrapper: ReturnType<typeof renderDateRangePicker>['wrapper']) =>
      wrapper.findTrigger().getElement().querySelector('[class*="trigger-text-collapsed"]');
    test('takes the gap between the options from the container', () => {
      const getComputedStyle = window.getComputedStyle;
      jest
        .spyOn(window, 'getComputedStyle')
        .mockImplementation(element =>
          element.getAttribute('data-awsui-inline-options-measure') === 'container'
            ? ({ columnGap: '2px' } as CSSStyleDeclaration)
            : getComputedStyle(element)
        );
      jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const measure = this.getAttribute('data-awsui-inline-options-measure');
        const optionsCount = this.firstElementChild?.children.length ?? 0;
        const width = measure === 'trigger' ? 100 : measure === 'container' ? 4 + 42 * optionsCount + 100 : 40;
        return { width } as DOMRect;
      });
      mockAvailableWidth = 230;
      const { wrapper } = renderDateRangePicker({ inlineRelativeOptions: options });
      expect(getOptionTexts(wrapper)).toEqual(['1h', '1d', '1w']);
    });
    test('measures the options again when their widths change but their total width does not', () => {
      const widths: Record<string, number> = { '5m': 30, '30m': 50 };
      jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const measure = this.getAttribute('data-awsui-inline-options-measure');
        const optionsWidth = Array.from(this.firstElementChild?.children ?? []).reduce(
          (sum, option) => sum + widths[option.textContent ?? ''],
          0
        );
        const width =
          measure === 'trigger'
            ? 100
            : measure === 'container'
              ? 4 + optionsWidth + 100
              : widths[this.textContent ?? ''];
        return { width } as DOMRect;
      });
      mockAvailableWidth = 140;
      const fiveMinutes = { key: 'five-minutes', amount: 5, unit: 'minute', priority: 1 } as const;
      const thirtyMinutes = { key: 'thirty-minutes', amount: 30, unit: 'minute' } as const;
      const { container, rerender } = render(
        <DateRangePicker {...defaultProps} inlineRelativeOptions={[fiveMinutes, thirtyMinutes]} />
      );
      const wrapper = createWrapper(container).findDateRangePicker()!;
      expect(getOptionTexts(wrapper)).toEqual(['5m']);
      expect(getCollapsedText(wrapper)).toBeNull();
      rerender(<DateRangePicker {...defaultProps} inlineRelativeOptions={[thirtyMinutes, fiveMinutes]} />);
      expect(getOptionTexts(wrapper)).toEqual(['5m']);
      expect(getCollapsedText(wrapper)).toBeNull();
    });
    test('always shows the group of the selected option when it fits', () => {
      mockAvailableWidth = 184;
      const { wrapper } = renderDateRangePicker({
        inlineRelativeOptions: options,
        value: { type: 'relative', key: 'one-hour', amount: 1, unit: 'hour' },
      });
      expect(getOptionTexts(wrapper)).toEqual(['1h', '1d']);
      expect(getCollapsedText(wrapper)).toBeNull();
    });
    test('shows only the selected option when its group does not fit', () => {
      mockAvailableWidth = 150;
      const { wrapper } = renderDateRangePicker({
        inlineRelativeOptions: options,
        value: { type: 'relative', key: 'one-hour', amount: 1, unit: 'hour' },
      });
      expect(getOptionTexts(wrapper)).toEqual(['1h']);
      expect(getCollapsedText(wrapper)).toBeNull();
    });
    test('shows only the icon in the trigger when a single option does not fit', () => {
      mockAvailableWidth = 100;
      const { wrapper } = renderDateRangePicker({
        inlineRelativeOptions: options,
        value: { type: 'relative', key: 'one-hour', amount: 1, unit: 'hour' },
      });
      expect(getOptionTexts(wrapper)).toEqual(['1h']);
      expect(getCollapsedText(wrapper)!.textContent).toBe('Custom');
    });
    test('keeps the text of a relative range that is not an option, at any width', () => {
      mockAvailableWidth = 100;
      const { wrapper } = renderDateRangePicker({
        inlineRelativeOptions: options,
        value: { type: 'relative', amount: 7, unit: 'day' },
      });
      expect(getOptionTexts(wrapper)).toEqual(['1w']);
      expect(getCollapsedText(wrapper)).toBeNull();
    });
  });
});
