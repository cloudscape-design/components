// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useState } from 'react';
import clsx from 'clsx';

import { useUniqueId, warnOnce } from '@cloudscape-design/component-toolkit/internal';

import { useFormFieldContext } from '../../contexts/form-field';
import { useGridKeyboardNavigation } from '../../internal/hooks/use-grid-keyboard-navigation';
import { DateRangePickerProps } from '../interfaces';
import { getOptionKey } from './option-key';

import testutilStyles from '../test-classes/styles.css.js';
import styles from './styles.css.js';

const maxValuesPerUnit = 10;

interface RelativeOptionsGridProps {
  // When stacked, the unit headings are displayed above the rows of options,
  // instead of next to them.
  stacked: boolean;
  ariaLabel?: string;
  options: ReadonlyArray<DateRangePickerProps.RelativeOption>;
  units: ReadonlyArray<DateRangePickerProps.TimeUnit>;
  selectedKey: string | null;
  onSelect: (option: DateRangePickerProps.RelativeOption) => void;
  formatUnit?: (unit: DateRangePickerProps.TimeUnit, amount: number) => string;
  formatRelativeRange?: (value: DateRangePickerProps.RelativeValue) => string;
}

export function RelativeOptionsGrid({
  stacked,
  ariaLabel,
  options,
  units,
  selectedKey,
  onSelect,
  formatUnit,
  formatRelativeRange,
}: RelativeOptionsGridProps) {
  const { ariaDescribedby } = useFormFieldContext({});
  const name = useUniqueId('awsui-relative-options-grid-');
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  const { registerElement, onKeyDown } = useGridKeyboardNavigation();

  const rows = units
    .map(unit => ({ unit, options: options.filter(option => option.unit === unit) }))
    .filter(row => row.options.length > 0);

  // The only tab stop is the focused option, else the selected one, else the first.
  const optionKeys = rows.flatMap(row => row.options.map(getOptionKey));
  const tabStopKey = [focusedKey, selectedKey].find(key => key !== null && optionKeys.includes(key)) ?? optionKeys[0];

  // Every row has as many columns as the longest one, so that the options stay aligned across rows.
  const columns = Math.max(0, ...rows.map(row => row.options.length));

  for (const row of rows) {
    const values = new Set(row.options.map(option => option.amount)).size;
    if (values > maxValuesPerUnit) {
      warnOnce(
        'DateRangePicker',
        `The relativeOptions with the grid layout have ${values} distinct values for the unit "${row.unit}". The grid is designed for up to ${maxValuesPerUnit} values per unit.`
      );
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedby}
      className={clsx(styles['options-grid'], stacked && styles['options-grid-stacked'])}
      style={{ '--awsui-internal-options-grid-columns': columns } as React.CSSProperties}
      onKeyDown={onKeyDown}
    >
      {rows.map((row, rowIndex) => (
        <React.Fragment key={row.unit}>
          <span className={styles['options-grid-heading']}>{formatUnit?.(row.unit, NaN)}</span>
          <div className={styles['options-grid-row']}>
            {row.options.map((option, columnIndex) => {
              const key = getOptionKey(option);
              const selected = key === selectedKey;

              return (
                <div
                  key={key}
                  className={clsx(styles['options-grid-option'], selected && styles['options-grid-option-selected'])}
                >
                  <input
                    ref={input => registerElement(rowIndex, columnIndex, input)}
                    type="radio"
                    name={name}
                    tabIndex={key === tabStopKey ? 0 : -1}
                    className={clsx(styles['options-grid-input'], testutilStyles['relative-range-grid-option'])}
                    data-amount={option.amount}
                    data-unit={option.unit}
                    checked={selected}
                    aria-label={formatRelativeRange?.(option)}
                    onFocus={() => setFocusedKey(key)}
                    onChange={() => onSelect(option)}
                  />
                  {option.amount}
                </div>
              );
            })}
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}
