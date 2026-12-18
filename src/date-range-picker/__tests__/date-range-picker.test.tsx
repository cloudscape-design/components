// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import * as React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import Mockdate from 'mockdate';

import { warnOnce } from '@cloudscape-design/component-toolkit/internal';

import DateRangePicker, { DateRangePickerProps } from '../../../lib/components/date-range-picker';
import FormField from '../../../lib/components/form-field';
import TestI18nProvider from '../../../lib/components/i18n/testing';
import { LiveRegionController } from '../../../lib/components/live-region/controller.js';
import createWrapper from '../../../lib/components/test-utils/dom';
import DateRangePickerWrapper from '../../../lib/components/test-utils/dom/date-range-picker';
import { NonCancelableEventHandler } from '../../types/events';
import { changeMode } from './change-mode';
import { i18nStrings } from './i18n-strings';
import { isValidRange } from './is-valid-range';

import segmentedStyles from '../../../lib/components/segmented-control/styles.css.js';

LiveRegionController.defaultDelay = 0;

jest.mock('@cloudscape-design/component-toolkit/internal', () => ({
  ...jest.requireActual('@cloudscape-design/component-toolkit/internal'),
  warnOnce: jest.fn(),
}));

afterEach(() => {
  (warnOnce as jest.Mock).mockReset();
});

let spy: jest.SpyInstance;
beforeEach(() => {
  jest.clearAllMocks();
  spy = jest.spyOn(Date.prototype, 'getTimezoneOffset').mockImplementation(() => 0);
});
afterEach(() => {
  spy.mockRestore();
});

const dayRelativeOptions = [
  { amount: 5, unit: 'hour', type: 'relative', key: 'five-hours' },
  { amount: 10, unit: 'hour', type: 'relative', key: 'ten-hours' },
] as DateRangePickerProps['relativeOptions'];

const monthRelativeOptions = [
  { amount: 5, unit: 'month', type: 'relative', key: 'five-months' },
  { amount: 10, unit: 'month', type: 'relative', key: 'ten-months' },
] as DateRangePickerProps['relativeOptions'];

const defaultProps: DateRangePickerProps = {
  locale: 'en-US',
  i18nStrings,
  value: null,
  relativeOptions: [],
  onChange: () => {},
  isValidRange,
};

const absoluteValue: DateRangePickerProps.Value = { type: 'absolute', startDate: '2018-01-02', endDate: '2018-01-05' };
const relativeValue: DateRangePickerProps.Value = { type: 'relative', amount: 5, unit: 'minute' };

function renderDateRangePicker(props: DateRangePickerProps = defaultProps) {
  const { container } = render(<DateRangePicker {...props} />);
  const wrapper = createWrapper(container).findDateRangePicker()!;
  return { wrapper };
}

function expectToHaveFocus(element: HTMLElement) {
  expect(element === document.activeElement || element.contains(document.activeElement)).toBe(true);
}

describe('Date range picker', () => {
  describe.each(['day', 'month'] as const)('With granularity of %s', granularity => {
    const currentModeDefaultProps: DateRangePickerProps = {
      ...defaultProps,
      granularity,
      relativeOptions: granularity === 'day' ? dayRelativeOptions : monthRelativeOptions,
    };
    const optionTen = granularity === 'day' ? 'ten-hours' : 'ten-months';
    const optionFive = granularity === 'day' ? 'five-hours' : 'five-months';
    const findAt = granularity === 'day' ? 'findDateAt' : 'findMonthAt';

    describe('accessibility attributes', () => {
      test('aria-describedby', () => {
        const { wrapper } = renderDateRangePicker({ ...currentModeDefaultProps, ariaDescribedby: '#element' });
        expect(wrapper.findTrigger().getElement()).toHaveAttribute('aria-describedby', '#element');

        wrapper.openDropdown();
        expect(wrapper.findDropdown()!.getElement()).toHaveAttribute('aria-describedby', '#element');
      });

      test('aria-labelledby', () => {
        const { wrapper } = renderDateRangePicker({ ...currentModeDefaultProps, ariaLabelledby: '#element' });
        expect(wrapper.findTrigger().getElement()).toHaveAttribute(
          'aria-labelledby',
          expect.stringContaining('#element')
        );

        wrapper.openDropdown();
        expect(wrapper.findDropdown()!.getElement()).toHaveAttribute(
          'aria-labelledby',
          expect.stringContaining('#element')
        );
      });

      test('aria-label', () => {
        const { wrapper } = renderDateRangePicker({ ...currentModeDefaultProps, ariaLabel: 'Custom label' });
        const trigger = wrapper.findTrigger().getElement();
        expect(trigger).toHaveAccessibleName('Custom label');
      });

      test('aria-invalid', () => {
        const { wrapper } = renderDateRangePicker({ ...currentModeDefaultProps, invalid: true });
        expect(wrapper.findTrigger().getElement()).toHaveAttribute('aria-invalid', 'true');
      });

      test('controlId', () => {
        const { wrapper } = renderDateRangePicker({ ...currentModeDefaultProps, controlId: 'test' });
        expect(wrapper.findTrigger().getElement()).toHaveAttribute('id', 'test');
      });

      test('appends ariaLabel to the form field label', () => {
        const { container } = render(
          <FormField label="form-field-label">
            <DateRangePicker {...currentModeDefaultProps} ariaLabel="aria-label" />
          </FormField>
        );
        const wrapper = createWrapper(container).findDateRangePicker()!;
        const trigger = wrapper.findTrigger().getElement();
        expect(trigger).toHaveAccessibleName('form-field-label aria-label');
      });

      test('appends ariaLabel to the ariaLabelledby prop', () => {
        const { container } = render(
          <FormField label="form-field-label">
            <div id="custom-arialabelledby">custom-aria-labelledby</div>
            <DateRangePicker
              {...currentModeDefaultProps}
              ariaLabelledby="custom-arialabelledby"
              ariaLabel="aria-label"
            />
          </FormField>
        );
        const wrapper = createWrapper(container).findDateRangePicker()!;
        const trigger = wrapper.findTrigger().getElement();
        expect(trigger).toHaveAccessibleName('custom-aria-labelledby aria-label');
      });

      test('correctly labels the dropdown trigger with the selected value', () => {
        const value = { type: 'relative', amount: 5, unit: 'day' } as const;
        const { container } = render(
          <FormField label="Label">
            <DateRangePicker {...currentModeDefaultProps} value={value} />
          </FormField>
        );
        const wrapper = createWrapper(container).findDateRangePicker()!;
        expect(wrapper.findTrigger().getElement()).toHaveAccessibleName(
          'Label ' + i18nStrings.formatRelativeRange!(value)
        );
      });

      test('does not pass through form field context to dropdown elements', () => {
        const { container } = render(
          <FormField label="Label">
            <DateRangePicker {...currentModeDefaultProps} />
          </FormField>
        );
        const wrapper = createWrapper(container).findDateRangePicker()!;
        wrapper.openDropdown();
        const dropdown = wrapper.findDropdown()!;

        expect(dropdown.findRelativeRangeRadioGroup()!.getElement()).toHaveAccessibleName(
          i18nStrings.relativeRangeSelectionHeading
        );

        dropdown.findRelativeRangeRadioGroup()!.findButtons().at(-1)!.findNativeInput().click();
        expect(dropdown.findCustomRelativeRangeDuration()!.findNativeInput().getElement()).toHaveAccessibleName(
          i18nStrings.customRelativeRangeDurationLabel
        );
        expect(dropdown.findCustomRelativeRangeUnit()!.findTrigger().getElement()).toHaveAccessibleName(
          [i18nStrings.customRelativeRangeUnitLabel, granularity === 'day' ? 'minutes' : 'months'].join(' ')
        );

        changeMode(wrapper, 'absolute');

        expect(dropdown.findStartDateInput()!.findNativeInput()!.getElement()).toHaveAccessibleName(
          granularity === 'day' ? i18nStrings.startDateLabel : i18nStrings.startMonthLabel
        );
        expect(dropdown.findEndDateInput()!.findNativeInput()!.getElement()).toHaveAccessibleName(
          granularity === 'day' ? i18nStrings.endDateLabel : i18nStrings.endMonthLabel
        );
        if (granularity === 'day') {
          expect(dropdown.findStartTimeInput()!.findNativeInput()!.getElement()).toHaveAccessibleName(
            i18nStrings.startTimeLabel
          );
          expect(dropdown.findEndTimeInput()!.findNativeInput()!.getElement()).toHaveAccessibleName(
            i18nStrings.endTimeLabel
          );
        } else {
          expect(dropdown.findStartTimeInput()).toBeNull();
          expect(dropdown.findEndTimeInput()).toBeNull();
        }
      });

      test('toolbar accessible name', () => {
        const { wrapper } = renderDateRangePicker();
        wrapper.openDropdown();
        const modeSelector = wrapper.findDropdown()!.findSelectionModeSwitch()!.findModesAsSegments();
        expect(modeSelector.findByClassName(segmentedStyles['segment-part'])!.getElement()).toHaveAccessibleName(
          i18nStrings.modeSelectionLabel
        );
      });

      test('does not have aria-expanded', () => {
        const { wrapper } = renderDateRangePicker();
        expect(wrapper.findTrigger().getElement()).not.toHaveAttribute('aria-expanded');
        wrapper.openDropdown();
        expect(wrapper.findDropdown()!.getElement()).not.toHaveAttribute('aria-expanded');
      });
    });

    test('closes the open dropdown when disabled', () => {
      const onChange = jest.fn();
      const props = { ...currentModeDefaultProps, onChange };
      const { container, rerender } = render(<DateRangePicker {...props} />);
      const wrapper = createWrapper(container).findDateRangePicker()!;
      wrapper.openDropdown();
      expect(wrapper.findDropdown()).not.toBeNull();

      rerender(<DateRangePicker {...props} disabled={true} />);
      expect(wrapper.findDropdown()).toBeNull();
      expect(onChange).not.toHaveBeenCalled();

      rerender(<DateRangePicker {...props} />);
      expect(wrapper.findDropdown()).toBeNull();
      wrapper.openDropdown();
      wrapper.findDropdown()!.findRelativeRangeRadioGroup()!.findInputByValue(optionTen)!.click();
      wrapper.findDropdown()!.findApplyButton().click();
      expect(onChange).toHaveBeenCalledTimes(1);
    });

    test('closes the dropdown when clicking the trigger while it is open', () => {
      const { container } = render(<DateRangePicker {...currentModeDefaultProps} />);
      const wrapper = createWrapper(container).findDateRangePicker()!;
      wrapper.findTrigger().click();
      expect(wrapper.findDropdown()).not.toBeNull();
      wrapper.findTrigger().click();
      expect(wrapper.findDropdown()).toBeNull();
    });

    test('opens relative range mode by default', () => {
      const { wrapper } = renderDateRangePicker({ ...currentModeDefaultProps } as DateRangePickerProps);
      wrapper.openDropdown();
      expect(wrapper.findDropdown()!.findRelativeRangeRadioGroup()).not.toBeNull();
    });

    test('opens absolute range mode by default if no relative ranges are provided', () => {
      const { wrapper } = renderDateRangePicker({ ...currentModeDefaultProps, relativeOptions: [] });
      wrapper.openDropdown();
      expect(wrapper.findDropdown()!.findRelativeRangeRadioGroup()).toBeNull();
    });

    test('shows the clear button by default', () => {
      const { wrapper } = renderDateRangePicker({ ...currentModeDefaultProps } as DateRangePickerProps);
      wrapper.openDropdown();
      expect(wrapper.findDropdown()!.findClearButton()).not.toBeNull();
    });

    test('hides the clear button if specified', () => {
      const { wrapper } = renderDateRangePicker({ ...currentModeDefaultProps, showClearButton: false });
      wrapper.openDropdown();
      expect(wrapper.findDropdown()!.findClearButton()).toBeNull();
    });

    describe('checkControlled', () => {
      test('should log a warning when no onChange is undefined', () => {
        renderDateRangePicker({ ...currentModeDefaultProps, onChange: undefined });
        expect(warnOnce).toHaveBeenCalledTimes(1);
        expect(warnOnce).toHaveBeenCalledWith(
          'DateRangePicker',
          'You provided `value` prop without an `onChange` handler. This will render a read-only component. If the component should be mutable, set an `onChange` handler.'
        );
      });

      test('should not log a warning when onChange is provided', () => {
        renderDateRangePicker({ ...currentModeDefaultProps, onChange: () => {} });
        expect(warnOnce).not.toHaveBeenCalled();
      });
    });

    describe('validation', () => {
      let onChangeSpy: jest.Mock<NonCancelableEventHandler<DateRangePickerProps.ChangeDetail>>;
      let wrapper: DateRangePickerWrapper;

      beforeEach(() => {
        onChangeSpy = jest.fn();
        ({ wrapper } = renderDateRangePicker({
          ...currentModeDefaultProps,
          onChange: event => onChangeSpy(event.detail),
          isValidRange: value => {
            if (value === null) {
              return {
                valid: false,
                errorMessage: 'No range selected',
              };
            }
            const invalid = value.type === 'relative' && value.amount === 10;
            return invalid ? { valid: false, errorMessage: '10 is not allowed.' } : { valid: true };
          },
        }));
      });

      test('falls back to value = null when invalid value type is provided', () => {
        const value: any = { type: 'invalid' };
        renderDateRangePicker({ ...currentModeDefaultProps, value });

        expect(warnOnce).toHaveBeenCalledTimes(1);
        expect(warnOnce).toHaveBeenCalledWith(
          'DateRangePicker',
          'You provided an invalid value. Reverting back to default.'
        );
      });

      test('produces the value even if validation does not catch an incomplete range', () => {
        Mockdate.set(new Date('2026-01-01T12:30:20'));
        wrapper.openDropdown();

        changeMode(wrapper, 'absolute');
        wrapper.findDropdown()![findAt]('right', 3, 3).click();

        wrapper.findDropdown()!.findApplyButton().click();

        const dayObjectProperties = { endDate: 'T23:59:59+00:00', type: 'absolute' };
        const monthObjectProperties = { endDate: '', startDate: '2026-09', type: 'absolute' };

        expect(onChangeSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            value: expect.objectContaining(granularity === 'day' ? dayObjectProperties : monthObjectProperties),
          })
        );
        Mockdate.reset();
      });

      test('should not fire onChange if the date is invalid', () => {
        wrapper.openDropdown();
        wrapper.findDropdown()!.findRelativeRangeRadioGroup()!.findInputByValue(optionTen)!.click();
        wrapper.findDropdown()!.findApplyButton().click();

        expect(onChangeSpy).toHaveBeenCalledTimes(0);
      });

      test('does not display the error message until after the first submit', () => {
        wrapper.openDropdown();
        wrapper.findDropdown()!.findRelativeRangeRadioGroup()!.findInputByValue(optionTen)!.click();
        expect(wrapper.findDropdown()!.findValidationError()).toBeNull();

        wrapper.findDropdown()!.findApplyButton().click();
        expect(wrapper.findDropdown()!.findValidationError()?.getElement()).toHaveTextContent('10 is not allowed.');
        expect(createWrapper().findLiveRegion()!.getElement()).toHaveTextContent('10 is not allowed.');
      });

      test('after rendering the error once, displays subsequent errors in real time', () => {
        wrapper.openDropdown();
        wrapper.findDropdown()!.findRelativeRangeRadioGroup()!.findInputByValue(optionTen)!.click();
        wrapper.findDropdown()!.findApplyButton().click();

        wrapper.findDropdown()!.findRelativeRangeRadioGroup()!.findInputByValue(optionFive)!.click();
        expect(wrapper.findDropdown()!.findValidationError()).toBeNull();

        wrapper.findDropdown()!.findRelativeRangeRadioGroup()!.findInputByValue(optionTen)!.click();
        expect(wrapper.findDropdown()!.findValidationError()?.getElement()).toHaveTextContent('10 is not allowed.');
      });

      test('resets validation state when switching between modes', () => {
        wrapper.openDropdown();
        wrapper.findDropdown()!.findRelativeRangeRadioGroup()!.findInputByValue(optionTen)!.click();
        expect(wrapper.findDropdown()!.findValidationError()).toBeNull();

        wrapper.findDropdown()!.findApplyButton().click();
        expect(wrapper.findDropdown()!.findValidationError()?.getElement()).toHaveTextContent('10 is not allowed.');

        changeMode(wrapper, 'absolute');
        expect(wrapper.findDropdown()!.findValidationError()).toBeNull();

        changeMode(wrapper, 'relative');
        expect(wrapper.findDropdown()!.findValidationError()).toBeNull();
      });

      test('reannounces error text when apply is clicked', async () => {
        Mockdate.set(new Date('2020-01-01T12:30:20'));
        ({ wrapper } = renderDateRangePicker({
          ...defaultProps,
          isValidRange: value => {
            if (value === null) {
              return {
                valid: false,
                errorMessage: 'No range selected',
              };
            }
            if (value.type === 'relative' && value.amount === 10) {
              return { valid: false, errorMessage: '10 is not allowed.' };
            }
            if (value.type === 'absolute') {
              const [endDateWithoutTime] = value.endDate.split('T');

              if (!endDateWithoutTime) {
                return {
                  valid: false,
                  errorMessage: 'You must provide an end date',
                };
              }

              if (value.startDate < '2020-01-01T00:00:00') {
                return {
                  valid: false,
                  errorMessage: 'The range cannot start before 2020',
                };
              }
            }
            return { valid: true };
          },
        }));
        wrapper.openDropdown();
        changeMode(wrapper, 'absolute');
        wrapper.findDropdown()?.findDateAt('left', 1, 1).click();
        wrapper.findDropdown()!.findApplyButton().click();

        const liveRegion = document.querySelectorAll('[aria-live=polite]')![2];

        // announces first validation error
        await waitFor(() => expect(liveRegion).toHaveTextContent('You must provide an end date'));

        wrapper.findDropdown()?.findDateAt('left', 1, 3).click();

        // announces different validation error
        await waitFor(() => expect(liveRegion).toHaveTextContent('The range cannot start before 2020'));

        wrapper.findDropdown()!.findApplyButton().click();

        // re-announces second validation error, indicated by the trailing dot.
        await waitFor(() => expect(liveRegion).toHaveTextContent('The range cannot start before 2020.'));

        Mockdate.reset();
      });
    });

    describe('change event', () => {
      let onChangeSpy: jest.Mock<NonCancelableEventHandler<DateRangePickerProps.ChangeDetail>>;
      let wrapper: DateRangePickerWrapper;

      beforeEach(() => Mockdate.set(new Date('2020-10-01T12:30:20')));
      afterEach(() => Mockdate.reset());

      beforeEach(() => {
        onChangeSpy = jest.fn();
        ({ wrapper } = renderDateRangePicker({
          ...currentModeDefaultProps,
          onChange: event => onChangeSpy(event.detail),
        }));
      });

      test('should fire when clearing the selection', () => {
        wrapper.openDropdown();
        wrapper.findDropdown()!.findClearButton()!.click();

        expect(onChangeSpy).toHaveBeenCalledTimes(1);
        expect(onChangeSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            value: null,
          })
        );
      });

      test('should not fire when canceling the selection', () => {
        wrapper.openDropdown();
        wrapper.findDropdown()!.findCancelButton().click();

        expect(onChangeSpy).toHaveBeenCalledTimes(0);
      });
    });

    describe('range selector mode', () => {
      (['absolute-only', 'relative-only'] as const).forEach(rangeSelectorMode =>
        test(`shows no mode switcher when mode = ${rangeSelectorMode} and value = null`, () => {
          const { wrapper } = renderDateRangePicker({ ...currentModeDefaultProps, rangeSelectorMode });
          wrapper.openDropdown();

          expect(wrapper.findDropdown()!.findSelectionModeSwitch()).toBeNull();
        })
      );

      (
        [
          ['absolute-only', relativeValue],
          ['relative-only', absoluteValue],
        ] as const
      ).forEach(([rangeSelectorMode, value]) =>
        test(`uses null as value when mode = ${rangeSelectorMode} and value.type = ${value.type}`, () => {
          const { wrapper } = renderDateRangePicker({ ...currentModeDefaultProps, rangeSelectorMode, value });
          wrapper.openDropdown();

          expect(wrapper.findTrigger().getElement()).toHaveTextContent('');
        })
      );

      test('focuses dropdown when opened', () => {
        const { wrapper } = renderDateRangePicker();
        wrapper.openDropdown();

        expectToHaveFocus(wrapper.findDropdown()!.getElement());
      });

      describe('value compatibility for compatible cases', () => {
        afterEach(() => {
          jest.clearAllMocks();
        });

        const compatibleCases: [string, DateRangePickerProps.RangeSelectorMode, null | DateRangePickerProps.Value][] = [
          ['default mode with null value', 'default', null],
          ['default mode with absolute value', 'default', absoluteValue],
          ['default mode with relative value', 'default', relativeValue],
          ['absolute-only mode with null value', 'absolute-only', null],
          ['absolute-only mode with absolute value', 'absolute-only', absoluteValue],
          ['relative-only mode with null value', 'relative-only', null],
          ['relative-only mode with relative value', 'relative-only', relativeValue],
        ];

        test.each(compatibleCases)('does not show warning for %s', (_, rangeSelectorMode, value) => {
          renderDateRangePicker({ ...defaultProps, rangeSelectorMode, value });
          expect(warnOnce).not.toHaveBeenCalled();
        });
      });

      describe('value compatibility for incompatible cases', () => {
        afterEach(() => {
          jest.clearAllMocks();
        });

        const incompatibleCases: [string, DateRangePickerProps.RangeSelectorMode, DateRangePickerProps.Value][] = [
          ['absolute-only mode with relative value', 'absolute-only', relativeValue],
          ['relative-only mode with absolute value', 'relative-only', absoluteValue],
        ];

        test.each(incompatibleCases)('shows warning for %s', (_, rangeSelectorMode, value) => {
          renderDateRangePicker({ ...defaultProps, rangeSelectorMode, value });
          expect(warnOnce).toHaveBeenCalledWith(
            'DateRangePicker',
            'The provided value does not correspond to the current range selector mode. Reverting back to default.'
          );
        });

        describe('isValidRange', () => {
          beforeEach(() => Mockdate.set(new Date('2020-10-01T12:30:20')));
          afterEach(() => Mockdate.reset());

          test('calls isValidRange without time part when dateOnly is enabled', () => {
            const expectedStartDate = granularity === 'month' ? `2019-09` : `2020-09-15`;

            const isValidRange = jest.fn().mockReturnValue({ valid: false, errorMessage: 'Error' });
            const { wrapper } = renderDateRangePicker({ ...currentModeDefaultProps, dateOnly: true, isValidRange });
            wrapper.openDropdown();
            changeMode(wrapper, 'absolute');
            // When endDate hasn't been selected
            wrapper.findDropdown()![findAt]('left', 3, 3).click();
            wrapper.findDropdown()!.findApplyButton().click();
            expect(isValidRange).toHaveBeenLastCalledWith(
              expect.objectContaining({ type: 'absolute', startDate: expectedStartDate, endDate: '' })
            );
            // When full range has been selected
            wrapper.findDropdown()![findAt]('right', 3, 3).click();
            wrapper.findDropdown()!.findApplyButton().click();

            expect(isValidRange).toHaveBeenLastCalledWith(
              expect.objectContaining({
                type: 'absolute',
                startDate: expectedStartDate,
                endDate: granularity === 'day' ? '2020-10-13' : '2020-09',
              })
            );
          });
        });

        describe('i18n', () => {
          test('supports using mode selector and modal footer props from i18n provider', () => {
            const { container } = render(
              <TestI18nProvider
                messages={{
                  'date-range-picker': {
                    'i18nStrings.relativeModeTitle': 'Custom relative',
                    'i18nStrings.absoluteModeTitle': 'Custom absolute',
                    'i18nStrings.clearButtonLabel': 'Custom clear',
                    'i18nStrings.cancelButtonLabel': 'Custom cancel',
                    'i18nStrings.applyButtonLabel': 'Custom apply',
                  },
                }}
              >
                <DateRangePicker {...currentModeDefaultProps} i18nStrings={undefined} />
              </TestI18nProvider>
            );
            const wrapper = createWrapper(container).findDateRangePicker()!;
            wrapper.openDropdown();
            const modeSwitch = wrapper.findDropdown()!.findSelectionModeSwitch()!.findModesAsSelect()!;
            modeSwitch.openDropdown();
            expect(modeSwitch.findDropdown().findOption(1)!.getElement()).toHaveTextContent('Custom relative');
            expect(modeSwitch.findDropdown().findOption(2)!.getElement()).toHaveTextContent('Custom absolute');
            expect(wrapper.findDropdown()!.findClearButton()!.getElement()).toHaveTextContent('Custom clear');
            expect(wrapper.findDropdown()!.findCancelButton()!.getElement()).toHaveTextContent('Custom cancel');
            expect(wrapper.findDropdown()!.findApplyButton()!.getElement()).toHaveTextContent('Custom apply');
          });
        });
      });
    });
  });
});

describe('I18nProvider locale', () => {
  const value: DateRangePickerProps.Value = {
    type: 'absolute',
    startDate: '2020-03-02T05:00:00+00:00',
    endDate: '2020-03-12T13:05:21+00:00',
  };

  function renderWithProviderLocale(props?: Partial<DateRangePickerProps>) {
    const { container } = render(
      <TestI18nProvider messages={{}} locale="de-DE">
        <DateRangePicker {...defaultProps} locale={undefined} value={value} {...props} />
      </TestI18nProvider>
    );
    const wrapper = createWrapper(container).findDateRangePicker()!;
    wrapper.openDropdown();
    return wrapper;
  }

  test('uses I18nProvider locale when no locale property is provided', () => {
    const wrapper = renderWithProviderLocale();
    expect(wrapper.findDropdown()!.findHeader().getElement()).toHaveTextContent('März 2020');
  });

  test('explicit locale property takes precedence over I18nProvider locale', () => {
    const wrapper = renderWithProviderLocale({ locale: 'en-US' });
    expect(wrapper.findDropdown()!.findHeader().getElement()).toHaveTextContent('March 2020');
  });
});

describe('renderTriggerContent', () => {
  test('renders custom trigger content when provided', () => {
    const { wrapper } = renderDateRangePicker({
      ...defaultProps,
      renderTriggerContent: () => <span>Custom trigger</span>,
    });
    expect(wrapper.findTrigger().getElement()).toHaveTextContent('Custom trigger');
  });

  test('preserves accessibility attributes with custom trigger content', () => {
    const { wrapper } = renderDateRangePicker({
      ...defaultProps,
      ariaLabel: 'Custom label',
      renderTriggerContent: () => <span>Custom trigger</span>,
    });
    expect(wrapper.findTrigger().getElement()).toHaveAccessibleName('Custom label Custom trigger');
  });
});

describe('disabled reason behavior', () => {
  const findDate = (wrapper: DateRangePickerWrapper) => wrapper.findDropdown()!.findDateAt('left', 2, 1);

  test('clicking on disabled reason does not close the calendar', () => {
    const { wrapper } = renderDateRangePicker({
      ...defaultProps,
      rangeSelectorMode: 'absolute-only',
      isDateEnabled: () => false,
      dateDisabledReason: () => 'Test',
    });

    wrapper.findTrigger().click();
    expect(wrapper.findDropdown()).not.toBe(null);

    findDate(wrapper).focus();
    expect(findDate(wrapper).findDisabledReason()!.getElement()).toHaveTextContent('Test');

    findDate(wrapper).findDisabledReason()!.click();
    expect(findDate(wrapper).findDisabledReason()).not.toBe(null);
    expect(wrapper.findDropdown()).not.toBe(null);
  });

  test('disabled reason tooltip can be closed with Escape', () => {
    const { wrapper } = renderDateRangePicker({
      ...defaultProps,
      rangeSelectorMode: 'absolute-only',
      isDateEnabled: () => false,
      dateDisabledReason: () => 'Test',
    });

    wrapper.findTrigger().click();
    expect(wrapper.findDropdown()).not.toBe(null);

    findDate(wrapper).focus();
    expect(findDate(wrapper).findDisabledReason()!.getElement()).toHaveTextContent('Test');

    fireEvent.keyDown(findDate(wrapper).getElement(), { key: 'Escape', code: 'Escape' });
    expect(wrapper.findDropdown()).not.toBe(null);
    expect(findDate(wrapper).findDisabledReason()).toBe(null);
  });
});
