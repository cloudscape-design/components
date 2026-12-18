// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useState } from 'react';
import clsx from 'clsx';

import { warnOnce } from '@cloudscape-design/component-toolkit/internal';

import InternalBox from '../../box/internal';
import { CalendarProps } from '../../calendar/interfaces';
import InternalFormField from '../../form-field/internal';
import { useInternalI18n } from '../../i18n/context';
import InternalInput from '../../input/internal';
import { RadioGroupProps } from '../../radio-group/interfaces';
import InternalRadioGroup from '../../radio-group/internal';
import InternalSelect from '../../select/internal';
import InternalSpaceBetween from '../../space-between/internal';
import { DateRangePickerProps } from '../interfaces';
import { getOptionKey, isOptionMatching, removeDuplicateKeylessOptions } from './option-key';
import { RelativeOptionsGrid } from './options-grid';

import testutilStyles from '../test-classes/styles.css.js';
import styles from './styles.css.js';

interface RelativeRangePickerProps extends Pick<CalendarProps, 'granularity'> {
  dateOnly: boolean;
  options: ReadonlyArray<DateRangePickerProps.RelativeOption>;
  initialSelection: DateRangePickerProps.RelativeValue | null;
  onChange: (range: DateRangePickerProps.RelativeValue) => void;
  i18nStrings?: DateRangePickerProps.I18nStrings;
  isSingleGrid: boolean;
  customUnits?: DateRangePickerProps.TimeUnit[];
  renderRelativeRangeContent?: DateRangePickerProps.RelativeRangeControl;
  layout: DateRangePickerProps.RelativeOptionsLayout;
}

interface UnitSelectOption {
  value: DateRangePickerProps.TimeUnit;
  label: string;
}

const monthUnits: ReadonlyArray<DateRangePickerProps.TimeUnit> = ['month', 'year'];
const dayUnits: ReadonlyArray<DateRangePickerProps.TimeUnit> = ['day', 'week', ...monthUnits];
const units: ReadonlyArray<DateRangePickerProps.TimeUnit> = ['second', 'minute', 'hour', ...dayUnits];

const CUSTOM_OPTION_SELECT_KEY = 'awsui-internal-custom-duration-key';

export default function RelativeRangePicker({
  dateOnly,
  options = [],
  initialSelection: initialRange,
  onChange: onChangeRangeSize,
  i18nStrings,
  isSingleGrid,
  customUnits,
  granularity = 'day',
  renderRelativeRangeContent,
  layout,
}: RelativeRangePickerProps) {
  const i18n = useInternalI18n('date-range-picker');
  const clientOptions = removeDuplicateKeylessOptions(options);
  const formatRelativeRange = i18n(
    'i18nStrings.formatRelativeRange',
    i18nStrings?.formatRelativeRange,
    format =>
      ({ amount, unit }) =>
        format({ amount, unit })
  );
  const formatUnit = i18n(
    'i18nStrings.formatUnit',
    i18nStrings?.formatUnit,
    format => (unit, amount) => format({ amount, unit })
  );

  const radioOptions: RadioGroupProps.RadioButtonDefinition[] = clientOptions.map(option => ({
    value: getOptionKey(option),
    label: formatRelativeRange?.(option),
  }));
  radioOptions.push({
    value: CUSTOM_OPTION_SELECT_KEY,
    label: i18n('i18nStrings.customRelativeRangeOptionLabel', i18nStrings?.customRelativeRangeOptionLabel),
    description: i18n(
      'i18nStrings.customRelativeRangeOptionDescription',
      i18nStrings?.customRelativeRangeOptionDescription
    ),
  });

  const isGrid = layout === 'grid';
  const [selectedRadio, setSelectedRadio] = useState(() => {
    const initialOption = initialRange && clientOptions.find(option => isOptionMatching(option, initialRange));
    if (initialOption) {
      return getOptionKey(initialOption);
    }
    if (initialRange && initialRange.key === undefined) {
      return isGrid ? null : CUSTOM_OPTION_SELECT_KEY;
    }
    return initialRange?.key ?? null;
  });

  let finalUnits = granularity === 'month' ? monthUnits : dateOnly ? dayUnits : units;
  if (customUnits) {
    finalUnits = customUnits.filter(unit => {
      if (units.includes(unit)) {
        return true;
      }
      warnOnce(
        'DateRangePicker',
        `Invalid unit found in customRelativeRangeUnits: ${unit}. This entry will be ignored.`
      );
      return false;
    });
  }

  let initialCustomTimeUnit: DateRangePickerProps.TimeUnit =
    granularity === 'month' ? 'month' : dateOnly ? 'day' : 'minute';
  if (!finalUnits.includes(initialCustomTimeUnit)) {
    initialCustomTimeUnit = finalUnits[0];
  }

  // In the grid, the custom range fields only follow the initial range if its unit is one of the custom range units.
  const initialCustomRange = initialRange && (!isGrid || finalUnits.includes(initialRange.unit)) ? initialRange : null;

  const [customDuration, setCustomDuration] = useState(() => {
    if (initialCustomRange) {
      return initialCustomRange.amount;
    }
    // NaN represents an empty duration
    return NaN;
  });

  const [customUnitOfTime, setCustomUnitOfTime] = useState<DateRangePickerProps.TimeUnit>(
    initialCustomRange?.unit ?? initialCustomTimeUnit
  );

  if (renderRelativeRangeContent) {
    return <>{renderRelativeRangeContent(initialRange, onChangeRangeSize)}</>;
  }

  const showRadioControl = clientOptions.length > 0;
  const showCustomControls = clientOptions.length === 0 || isGrid || selectedRadio === CUSTOM_OPTION_SELECT_KEY;
  const isCustomRangeAlignedWithRadios = showRadioControl && !isGrid;

  const onSelectGridOption = (option: DateRangePickerProps.RelativeOption) => {
    setSelectedRadio(getOptionKey(option));

    if (finalUnits.includes(option.unit)) {
      setCustomDuration(option.amount);
      setCustomUnitOfTime(option.unit);
    }

    onChangeRangeSize(option);
  };

  const onChangeCustomRange = (amount: number, unit: DateRangePickerProps.TimeUnit) => {
    if (isGrid) {
      setSelectedRadio(null);
    }
    onChangeRangeSize({ amount, unit, type: 'relative' });
  };

  return (
    <div>
      <InternalSpaceBetween size={isGrid ? 'l' : 'xs'} direction="vertical">
        {showRadioControl && (
          <InternalFormField
            {...{
              // The grid is named by an `aria-label` instead, so the heading is not displayed.
              label: !isGrid
                ? i18n('i18nStrings.relativeRangeSelectionHeading', i18nStrings?.relativeRangeSelectionHeading)
                : undefined,
              description:
                granularity === 'month' &&
                i18n(
                  'i18nStrings.relativeRangeSelectionMonthlyDescription',
                  i18nStrings?.relativeRangeSelectionMonthlyDescription
                ),
            }}
          >
            {isGrid ? (
              <RelativeOptionsGrid
                stacked={isSingleGrid}
                ariaLabel={i18n(
                  'i18nStrings.relativeRangeSelectionHeading',
                  i18nStrings?.relativeRangeSelectionHeading
                )}
                options={clientOptions}
                units={units}
                selectedKey={selectedRadio}
                onSelect={onSelectGridOption}
                formatUnit={formatUnit}
                formatRelativeRange={formatRelativeRange}
              />
            ) : (
              <InternalRadioGroup
                className={testutilStyles['relative-range-radio-group']}
                onChange={({ detail }) => {
                  setSelectedRadio(detail.value);

                  if (detail.value === CUSTOM_OPTION_SELECT_KEY) {
                    setCustomDuration(NaN);
                    setCustomUnitOfTime(initialCustomTimeUnit);
                    onChangeRangeSize({
                      amount: NaN,
                      unit: initialCustomTimeUnit,
                      type: 'relative',
                    });
                  } else {
                    const option = clientOptions.filter(o => getOptionKey(o) === detail.value)[0];
                    onChangeRangeSize(option);
                  }
                }}
                value={selectedRadio}
                items={radioOptions}
              />
            )}
          </InternalFormField>
        )}

        {showCustomControls && (
          <InternalSpaceBetween direction="vertical" size="xs">
            {!isCustomRangeAlignedWithRadios && !isGrid && (
              <InternalBox fontSize="body-m" color="text-body-secondary">
                {i18n(
                  'i18nStrings.customRelativeRangeOptionDescription',
                  i18nStrings?.customRelativeRangeOptionDescription
                )}
              </InternalBox>
            )}

            <div
              className={clsx(styles['custom-range'], {
                [styles['custom-range--no-padding']]: !isCustomRangeAlignedWithRadios,
              })}
            >
              <div
                className={clsx(styles['custom-range-form-controls'], {
                  [styles.vertical]: isSingleGrid,
                })}
              >
                <div className={styles['custom-range-duration']}>
                  <InternalFormField
                    label={i18n(
                      'i18nStrings.customRelativeRangeDurationLabel',
                      i18nStrings?.customRelativeRangeDurationLabel
                    )}
                  >
                    <InternalInput
                      type="number"
                      className={testutilStyles['custom-range-duration-input']}
                      value={isNaN(customDuration) || customDuration === 0 ? '' : customDuration?.toString()}
                      onChange={e => {
                        const amount = Number(e.detail.value);

                        setCustomDuration(amount);
                        onChangeCustomRange(amount, customUnitOfTime);
                      }}
                      placeholder={i18n(
                        'i18nStrings.customRelativeRangeDurationPlaceholder',
                        i18nStrings?.customRelativeRangeDurationPlaceholder
                      )}
                      __inheritFormFieldProps={true}
                    />
                  </InternalFormField>
                </div>

                <div className={styles['custom-range-unit']}>
                  <InternalFormField
                    label={i18n('i18nStrings.customRelativeRangeUnitLabel', i18nStrings?.customRelativeRangeUnitLabel)}
                  >
                    <InternalSelect
                      className={testutilStyles['custom-range-unit-select']}
                      selectedOption={
                        {
                          value: customUnitOfTime,
                          label: formatUnit?.(customUnitOfTime, customDuration),
                        } as UnitSelectOption
                      }
                      onChange={e => {
                        const { value: unit } = e.detail.selectedOption as UnitSelectOption;

                        setCustomUnitOfTime(unit);
                        onChangeCustomRange(customDuration, unit);
                      }}
                      options={finalUnits.map(unit => ({
                        value: unit,
                        label: formatUnit?.(unit, customDuration),
                      }))}
                      renderHighlightedAriaLive={option => option.label || option.value || ''}
                    />
                  </InternalFormField>
                </div>
              </div>
            </div>
          </InternalSpaceBetween>
        )}
      </InternalSpaceBetween>
    </div>
  );
}
