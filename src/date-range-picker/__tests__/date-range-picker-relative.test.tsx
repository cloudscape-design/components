// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import * as React from 'react';
import { render } from '@testing-library/react';
import Mockdate from 'mockdate';

import { warnOnce } from '@cloudscape-design/component-toolkit/internal';

import '../../__a11y__/to-validate-a11y';
import DateRangePicker, { DateRangePickerProps } from '../../../lib/components/date-range-picker';
import TestI18nProvider from '../../../lib/components/i18n/testing';
import createWrapper, { DateRangePickerWrapper } from '../../../lib/components/test-utils/dom';
import { NonCancelableEventHandler } from '../../types/events';
import { changeMode } from './change-mode';
import { i18nStrings } from './i18n-strings';
import { isValidRange } from './is-valid-range';

jest.mock('@cloudscape-design/component-toolkit/internal', () => ({
  ...jest.requireActual('@cloudscape-design/component-toolkit/internal'),
  warnOnce: jest.fn(),
}));

afterEach(() => {
  (warnOnce as jest.Mock).mockReset();
});

const defaultProps: DateRangePickerProps = {
  locale: 'en-US',
  i18nStrings,
  value: null,
  ariaLabel: 'Date range picker',
  onChange: () => {},
  relativeOptions: [
    { key: 'previous-5-minutes', amount: 5, unit: 'minute', type: 'relative' },
    { key: 'previous-30-minutes', amount: 30, unit: 'minute', type: 'relative' },
    { key: 'previous-1-hour', amount: 1, unit: 'hour', type: 'relative' },
    { key: 'previous-6-hours', amount: 6, unit: 'hour', type: 'relative' },
  ],
  isValidRange,
};

const outsideId = 'outside';
function renderDateRangePicker(props: DateRangePickerProps = defaultProps) {
  const ref = React.createRef<HTMLInputElement>();
  const { container, getByTestId } = render(
    <div>
      <button type="button" data-testid={outsideId}>
        click me
      </button>
      <DateRangePicker {...props} ref={ref} />
    </div>
  );
  const wrapper = createWrapper(container).findDateRangePicker()!;

  return { container, wrapper, ref, getByTestId };
}

function getCustomRelativeRangeUnits(wrapper: DateRangePickerWrapper) {
  return wrapper
    .findDropdown()!
    .findCustomRelativeRangeUnit()!
    .findDropdown()
    .findOptions()
    .map(option => option.getElement().textContent!.trim());
}

describe('Date range picker', () => {
  describe('relative mode', () => {
    describe.each(['day', 'month'] as const)('With granularity of %s', granularity => {
      describe.each([true, false] as const)('With dateOnly of %s', dateOnly => {
        beforeEach(() => Mockdate.set(new Date('2020-10-01T12:30:20')));
        afterEach(() => Mockdate.reset());

        const testMessagePrefix = granularity === 'month' ? 'Month granularity has no effect when ' : '';

        test(`${testMessagePrefix}a11y`, async () => {
          const { container, wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            dateOnly,
          });
          wrapper.findTrigger().click();

          await expect(container).toValidateA11y();
        });

        test(`${testMessagePrefix}a value without key selects the custom option when no option without key matches`, () => {
          const { wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            dateOnly,
            value: { type: 'relative', amount: 5, unit: 'minute' },
          });
          wrapper.findTrigger().click();
          const buttons = wrapper.findDropdown()!.findRelativeRangeRadioGroup()!.findButtons();

          expect(buttons.map(button => button.findNativeInput().getElement().checked)).toEqual([
            false,
            false,
            false,
            false,
            true,
          ]);
          expect(wrapper.findDropdown()!.findCustomRelativeRangeDuration()).not.toBeNull();
        });

        test(`${testMessagePrefix}reopening a saved custom range without key shows it in the custom range fields`, () => {
          const { wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            dateOnly,
            value:
              granularity === 'day'
                ? { type: 'relative', amount: 14, unit: 'day' }
                : { type: 'relative', amount: 12, unit: 'month' },
          });
          wrapper.findTrigger().click();
          const dropdown = wrapper.findDropdown()!;

          expect(
            dropdown.findRelativeRangeRadioGroup()!.findButtons().pop()!.findNativeInput().getElement()
          ).toBeChecked();
          expect(dropdown.findCustomRelativeRangeDuration()!.findNativeInput().getElement()).toHaveValue(
            granularity === 'day' ? 14 : 12
          );
          expect(dropdown.findCustomRelativeRangeUnit()!.findTrigger().getElement()).toHaveTextContent(
            granularity === 'day' ? 'days' : 'months'
          );
        });

        test(`${testMessagePrefix}a value without key selects the option without key with the same amount and unit`, () => {
          const { wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            dateOnly,
            relativeOptions: [
              { amount: 5, unit: 'minute', type: 'relative' },
              { amount: 1, unit: 'hour', type: 'relative' },
            ],
            value: { type: 'relative', amount: 1, unit: 'hour' },
          });
          wrapper.findTrigger().click();
          const radioGroup = wrapper.findDropdown()!.findRelativeRangeRadioGroup()!;

          expect(radioGroup.findButtons().map(button => button.findNativeInput().getElement().checked)).toEqual([
            false,
            true,
            false,
          ]);
          expect(wrapper.findDropdown()!.findCustomRelativeRangeDuration()).toBeNull();
        });

        test(`${testMessagePrefix}selecting a pre-defined option`, () => {
          const onChangeSpy: jest.Mock<NonCancelableEventHandler<DateRangePickerProps.ChangeDetail>> = jest.fn();
          const { wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            dateOnly,
            onChange: event => onChangeSpy(event.detail),
          });

          wrapper.findTrigger().click();

          wrapper.findDropdown()!.findRelativeRangeRadioGroup()!.findInputByValue('previous-5-minutes')!.click();
          wrapper.findDropdown()!.findApplyButton().click();
          expect(onChangeSpy).toHaveBeenCalledTimes(1);
          expect(onChangeSpy).toHaveBeenCalledWith(
            expect.objectContaining({
              value: {
                type: 'relative',
                amount: 5,
                unit: 'minute',
                key: 'previous-5-minutes',
              },
            })
          );
        });

        test(`${testMessagePrefix}selecting a custom option`, () => {
          const onChangeSpy: jest.Mock<NonCancelableEventHandler<DateRangePickerProps.ChangeDetail>> = jest.fn();
          const { wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            dateOnly,
            relativeOptions: [
              ...(defaultProps.relativeOptions ?? []),
              {
                key: `previous-3-${granularity === 'day' ? 'days' : 'months'}`,
                amount: 3,
                unit: granularity === 'day' ? 'day' : 'month',
                type: 'relative',
              },
            ],
            onChange: event => onChangeSpy(event.detail),
          });

          wrapper.findTrigger().click();
          wrapper.findDropdown()!.findRelativeRangeRadioGroup()!.findButtons()[5].findLabel().click();

          wrapper
            .findDropdown()!
            .findCustomRelativeRangeDuration()!
            .setInputValue(granularity === 'day' ? '14' : '12');
          wrapper.findDropdown()!.findCustomRelativeRangeUnit()!.openDropdown();
          //options are filtered or disabled with only
          wrapper
            .findDropdown()!
            .findCustomRelativeRangeUnit()!
            .selectOption(granularity === 'day' && !dateOnly ? 5 : 1);

          wrapper.findDropdown()!.findApplyButton().click();

          expect(onChangeSpy).toHaveBeenCalledTimes(1);

          const changeValues = {
            dayAndTime: {
              value: {
                type: 'relative',
                amount: 14,
                unit: 'week',
              },
            },
            dayOnly: {
              value: {
                type: 'relative',
                amount: 14,
                unit: 'day',
              },
            },
            monthOnly: {
              value: {
                type: 'relative',
                amount: 12,
                unit: 'month',
              },
            },
          };

          expect(onChangeSpy).toHaveBeenCalledWith(
            expect.objectContaining(
              changeValues[granularity === 'day' ? (dateOnly ? 'dayOnly' : 'dayAndTime') : 'monthOnly']
            )
          );
        });

        test(`${testMessagePrefix}custom unit and duration has correct aria-attributes`, () => {
          const { wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            dateOnly,
            onChange: () => undefined,
          });

          wrapper.findTrigger().click();
          wrapper.findDropdown()!.findRelativeRangeRadioGroup()!.findButtons()[4].findLabel().click();

          const durationAriaLabelId = wrapper
            .findDropdown()!
            .findCustomRelativeRangeDuration()!
            .findNativeInput()
            .getElement()
            .getAttribute('aria-labelledby')!
            .split(' ')[0];
          expect(wrapper.find(`#${durationAriaLabelId}`)!.getElement()).toHaveTextContent(
            i18nStrings.customRelativeRangeDurationLabel!
          );

          const unitAriaLabelId = wrapper
            .findDropdown()!
            .findCustomRelativeRangeUnit()!
            .findTrigger()
            .getElement()
            .getAttribute('aria-labelledby')!
            .split(' ')[0];
          expect(wrapper.find(`#${unitAriaLabelId}`)!.getElement()).toHaveTextContent(
            i18nStrings.customRelativeRangeUnitLabel!
          );
        });

        test(`${testMessagePrefix}remembers the selected option when switching modes`, () => {
          const { wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            dateOnly,
          });

          wrapper.findTrigger().click();
          wrapper.findDropdown()!.findRelativeRangeRadioGroup()!.findButtons()[2].findLabel().click();

          changeMode(wrapper, 'absolute');
          expect(wrapper.findDropdown()!.findRelativeRangeRadioGroup()).toBeNull();

          changeMode(wrapper, 'relative');
          expect(wrapper.findDropdown()!.findRelativeRangeRadioGroup()).not.toBeNull();

          expect(
            wrapper.findDropdown()!.findRelativeRangeRadioGroup()!.findButtons()[2].findNativeInput().getElement()
          ).toBeChecked();
        });

        test(`${testMessagePrefix}uses absolute mode by default when no relative options given`, () => {
          const { wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            dateOnly,
            relativeOptions: [],
          });

          wrapper.findTrigger().click();

          const modeSelector = wrapper.findDropdown()!.findSelectionModeSwitch().findModesAsSegments();
          expect(modeSelector.findSelectedSegment()!.getElement().textContent).toBe('Absolute range');
        });

        test(`${testMessagePrefix}shows no radios when no relative options given`, () => {
          const { wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            relativeOptions: [],
          });

          wrapper.findTrigger().click();
          changeMode(wrapper, 'relative');

          expect(!!wrapper.findDropdown()!.findRelativeRangeRadioGroup()).toBe(false);
        });

        test(`${testMessagePrefix}shows custom range description when no relative options given`, () => {
          const { wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            dateOnly,
            relativeOptions: [],
          });

          wrapper.findTrigger().click();
          changeMode(wrapper, 'relative');

          expect(wrapper.findDropdown()!.getElement().textContent).toContain('Set a custom range in the past');
        });

        test(`${testMessagePrefix}shows the correct custom units by default`, () => {
          const { wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            dateOnly,
            rangeSelectorMode: 'relative-only',
            relativeOptions: [],
          });
          wrapper.findTrigger().click();

          wrapper.findDropdown()!.findCustomRelativeRangeUnit()!.openDropdown();

          const unitsResults = {
            timeAndLarger: ['seconds', 'minutes', 'hours', 'days', 'weeks', 'months', 'years'],
            daysAndLarger: ['days', 'weeks', 'months', 'years'],
            monthsAndLarger: ['months', 'years'],
          };
          expect(getCustomRelativeRangeUnits(wrapper).sort()).toEqual(
            unitsResults[
              granularity === 'month' ? 'monthsAndLarger' : dateOnly ? 'daysAndLarger' : 'timeAndLarger'
            ].sort()
          );
        });

        test(`${testMessagePrefix}shows custom units list if specified`, () => {
          const { wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            dateOnly,
            rangeSelectorMode: 'relative-only',
            relativeOptions: [],
            customRelativeRangeUnits: ['hour', 'minute'],
          });
          wrapper.findTrigger().click();

          wrapper.findDropdown()!.findCustomRelativeRangeUnit()!.openDropdown();
          expect(getCustomRelativeRangeUnits(wrapper)).toEqual(['hours', 'minutes']);
        });

        test(`${testMessagePrefix}ensures default unit is a valid one specified from list`, () => {
          const { wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            dateOnly,
            rangeSelectorMode: 'relative-only',
            relativeOptions: [],
            customRelativeRangeUnits: ['hour', 'day'],
          });
          wrapper.findTrigger().click();
          expect(wrapper.findDropdown()!.findCustomRelativeRangeUnit()!.getElement()).toHaveTextContent(
            granularity === 'day' && dateOnly ? 'days' : 'hours'
          );
        });

        test(`${testMessagePrefix}warns about (and ignores) invalid custom units`, () => {
          const { wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            dateOnly,
            rangeSelectorMode: 'relative-only',
            relativeOptions: [],
            customRelativeRangeUnits: ['hour', 'minute', 'foo' as any],
          });
          wrapper.findTrigger().click();
          expect(warnOnce).toHaveBeenCalledWith(
            'DateRangePicker',
            'Invalid unit found in customRelativeRangeUnits: foo. This entry will be ignored.'
          );

          wrapper.findDropdown()!.findCustomRelativeRangeUnit()!.openDropdown();
          expect(getCustomRelativeRangeUnits(wrapper)).toEqual(['hours', 'minutes']);
        });

        test(`${testMessagePrefix}renders custom relative range content when provided`, () => {
          const customContent = <div data-testid="custom-relative-content">Custom relative range content</div>;
          const { wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            dateOnly,
            renderRelativeRangeContent: () => customContent,
          });

          wrapper.findTrigger().click();
          changeMode(wrapper, 'relative');

          expect(wrapper.findDropdown()!.getElement()).toContainHTML(
            '<div data-testid="custom-relative-content">Custom relative range content</div>'
          );
          expect(wrapper.findDropdown()!.findRelativeRangeRadioGroup()).toBeNull();
        });

        test(`${testMessagePrefix}calls setSelectedDate and uses selectedRange in custom relative content`, () => {
          const onChangeSpy = jest.fn();
          const testRange = { type: 'relative', unit: 'minute', amount: 15 } as DateRangePickerProps.RelativeValue;

          const customContent = (
            selectedRange: DateRangePickerProps.RelativeValue | null,
            setSelectedDate: (value: DateRangePickerProps.RelativeValue) => void
          ) => (
            <div>
              <span data-testid="selected-range">{selectedRange?.amount || 'none'}</span>
              <button data-testid="set-range" onClick={() => setSelectedDate(testRange)}>
                Set Range
              </button>
            </div>
          );

          const { wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            dateOnly,
            onChange: event => onChangeSpy(event.detail),
            renderRelativeRangeContent: customContent,
          });

          wrapper.findTrigger().click();
          changeMode(wrapper, 'relative');

          const dropdown = wrapper.findDropdown()!;

          // Verify initial display shows 'none'
          const selectedRangeSpan = dropdown.getElement().querySelector('[data-testid="selected-range"]');
          expect(selectedRangeSpan).toHaveTextContent('none');

          // Click the custom button to set range
          const setRangeButton = dropdown.getElement().querySelector('[data-testid="set-range"]') as HTMLButtonElement;
          setRangeButton?.click();

          // Verify display updates to show selected amount
          expect(selectedRangeSpan).toHaveTextContent('15');

          wrapper.findDropdown()!.findApplyButton().click();

          expect(onChangeSpy).toHaveBeenCalledWith(expect.objectContaining({ value: testRange }));
        });

        test(`${testMessagePrefix}handles null selectedRange in custom relative content`, () => {
          const onChangeSpy = jest.fn();

          const customContent = (selectedRange: DateRangePickerProps.RelativeValue | null) => (
            <div data-testid="null-range">{selectedRange ? 'has-value' : 'null-value'}</div>
          );

          const { wrapper } = renderDateRangePicker({
            ...defaultProps,
            granularity,
            dateOnly,
            value: null,
            onChange: event => onChangeSpy(event.detail),
            renderRelativeRangeContent: customContent,
          });

          wrapper.findTrigger().click();
          changeMode(wrapper, 'relative');

          const dropdown = wrapper.findDropdown()!;
          const nullRangeDiv = dropdown.getElement().querySelector('[data-testid="null-range"]');
          expect(nullRangeDiv).toHaveTextContent('null-value');
        });

        describe('i18n', () => {
          test(`${testMessagePrefix}supports using relative range props from i18n provider`, () => {
            const { container } = render(
              <TestI18nProvider
                messages={{
                  'date-range-picker': {
                    'i18nStrings.relativeRangeSelectionHeading': 'Custom choose range',
                    'i18nStrings.formatRelativeRange': 'Custom last {amount} {unit}',
                    'i18nStrings.customRelativeRangeOptionLabel': 'Custom custom range',
                    'i18nStrings.customRelativeRangeOptionDescription': 'Custom custom range description',
                  },
                }}
              >
                <DateRangePicker
                  {...defaultProps}
                  granularity={granularity}
                  dateOnly={dateOnly}
                  rangeSelectorMode="relative-only"
                  i18nStrings={undefined}
                />
              </TestI18nProvider>
            );

            const wrapper = createWrapper(container).findDateRangePicker()!;

            wrapper.openDropdown();
            expect(
              createWrapper(wrapper.findDropdown()!.getElement()).findFormField()!.findLabel()!.getElement()
            ).toHaveTextContent('Custom choose range');
            expect(
              wrapper.findDropdown()!.findRelativeRangeRadioGroup()!.findButtons()[0].findLabel()!.getElement()
            ).toHaveTextContent('Custom last 5 minute');
            expect(
              wrapper.findDropdown()!.findRelativeRangeRadioGroup()!.findButtons()[4]!.findLabel()!.getElement()
            ).toHaveTextContent('Custom custom range');
            expect(
              wrapper.findDropdown()!.findRelativeRangeRadioGroup()!.findButtons()[4]!.findDescription()!.getElement()
            ).toHaveTextContent('Custom custom range description');
          });
        });
      });
    });
  });
});
