// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useEffect, useRef } from 'react';
import clsx from 'clsx';

import {
  SingleTabStopNavigationAPI,
  SingleTabStopNavigationProvider,
  useSingleTabStopNavigation,
  useUniqueId,
  warnOnce,
} from '@cloudscape-design/component-toolkit/internal';

import { useFormFieldContext } from '../../contexts/form-field';
import handleKey, { isEventLike } from '../../internal/utils/handle-key';
import { DateRangePickerProps } from '../interfaces';
import { getOptionKey } from './option-key';

import testutilStyles from '../test-classes/styles.css.js';
import styles from './styles.css.js';

const maxValuesPerUnit = 10;

interface RelativeOptionsGridProps {
  // The unit headings are above the rows of options, instead of next to them.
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
  const gridRef = useRef<HTMLDivElement>(null);
  const navigationAPI = useRef<SingleTabStopNavigationAPI>(null);
  const focusedOption = useRef<HTMLElement | null>(null);

  const getRows = () =>
    Array.from(gridRef.current?.querySelectorAll<HTMLElement>(`.${styles['options-grid-row']}`) ?? []).map(row =>
      Array.from(row.querySelectorAll<HTMLElement>('input'))
    );

  const getNextFocusTarget = () => {
    const inputs = getRows().flat();
    return (
      inputs.find(input => input === focusedOption.current) ??
      inputs.find(input => input.matches(':checked')) ??
      inputs[0] ??
      null
    );
  };

  // The tab stop is the focused option, or the selected one, so it needs updating when the selection changes.
  useEffect(() => {
    navigationAPI.current?.updateFocusTarget();
  });

  const onFocus = (event: React.FocusEvent) => {
    focusedOption.current = event.target as HTMLElement;
    navigationAPI.current?.updateFocusTarget();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const rows = getRows();
    const rowIndex = rows.findIndex(row => row.includes(event.target as HTMLElement));
    if (rowIndex === -1 || !isEventLike(event)) {
      return;
    }
    const columnIndex = rows[rowIndex].indexOf(event.target as HTMLElement);

    const moveTo = (row: number, column: number) => {
      event.preventDefault();
      const targetRow = rows[Math.min(Math.max(row, 0), rows.length - 1)];
      targetRow[Math.min(Math.max(column, 0), targetRow.length - 1)].focus();
    };

    handleKey(event, {
      onInlineStart: () => moveTo(rowIndex, columnIndex - 1),
      onInlineEnd: () => moveTo(rowIndex, columnIndex + 1),
      onBlockStart: () => moveTo(rowIndex - 1, columnIndex),
      onBlockEnd: () => moveTo(rowIndex + 1, columnIndex),
      onHome: () => (event.ctrlKey ? moveTo(0, 0) : moveTo(rowIndex, 0)),
      onEnd: () => (event.ctrlKey ? moveTo(rows.length - 1, Infinity) : moveTo(rowIndex, Infinity)),
    });
  };

  // Every row has as many columns as the longest one, so the options stay aligned across rows.
  const columns = Math.max(...units.map(unit => options.filter(option => option.unit === unit).length));
  for (const unit of units) {
    const values = new Set(options.filter(option => option.unit === unit).map(option => option.amount)).size;
    if (values > maxValuesPerUnit) {
      warnOnce(
        'DateRangePicker',
        `The relativeOptions with the grid layout have ${values} distinct values for the unit "${unit}". The grid is designed for up to ${maxValuesPerUnit} values per unit.`
      );
    }
  }
  return (
    <SingleTabStopNavigationProvider
      ref={navigationAPI}
      navigationActive={true}
      getNextFocusTarget={getNextFocusTarget}
    >
      <div
        ref={gridRef}
        role="radiogroup"
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedby}
        className={clsx(styles['options-grid'], stacked && styles['options-grid-stacked'])}
        onFocus={onFocus}
        onKeyDown={onKeyDown}
      >
        {units.map(unit => {
          const unitOptions = options.filter(option => option.unit === unit);
          return (
            unitOptions.length > 0 && (
              <RelativeOptionsGridRow
                key={unit}
                heading={formatUnit?.(unit, NaN)}
                name={name}
                columns={columns}
                options={unitOptions}
                selectedKey={selectedKey}
                onSelect={onSelect}
                formatRelativeRange={formatRelativeRange}
              />
            )
          );
        })}
      </div>
    </SingleTabStopNavigationProvider>
  );
}

interface RelativeOptionsGridRowProps
  extends Pick<RelativeOptionsGridProps, 'options' | 'selectedKey' | 'onSelect' | 'formatRelativeRange'> {
  heading?: string;
  name: string;
  columns: number;
}

function RelativeOptionsGridRow({
  heading,
  name,
  columns,
  options,
  selectedKey,
  onSelect,
  formatRelativeRange,
}: RelativeOptionsGridRowProps) {
  return (
    <>
      <span className={styles['options-grid-heading']}>{heading}</span>
      <div
        className={styles['options-grid-row']}
        style={{ '--awsui-internal-options-grid-columns': columns } as React.CSSProperties}
      >
        {options.map(option => (
          <RelativeOptionsGridOption
            key={getOptionKey(option)}
            name={name}
            amount={option.amount}
            unit={option.unit}
            ariaLabel={formatRelativeRange?.(option)}
            selected={getOptionKey(option) === selectedKey}
            onSelect={() => onSelect(option)}
          />
        ))}
      </div>
    </>
  );
}

interface RelativeOptionsGridOptionProps {
  name: string;
  amount: number;
  unit: DateRangePickerProps.TimeUnit;
  ariaLabel?: string;
  selected: boolean;
  onSelect: () => void;
}

function RelativeOptionsGridOption({
  name,
  amount,
  unit,
  ariaLabel,
  selected,
  onSelect,
}: RelativeOptionsGridOptionProps) {
  const ref = useRef<HTMLInputElement>(null);
  const { tabIndex } = useSingleTabStopNavigation(ref);
  // The native radio button covers the box, so the box needs no role and clicks and focus go to the input.
  return (
    <div className={clsx(styles['options-grid-option'], selected && styles['options-grid-option-selected'])}>
      <input
        ref={ref}
        type="radio"
        name={name}
        tabIndex={tabIndex}
        className={clsx(styles['options-grid-input'], testutilStyles['relative-range-grid-option'])}
        data-amount={amount}
        data-unit={unit}
        checked={selected}
        aria-label={ariaLabel}
        onChange={onSelect}
      />
      {amount}
    </div>
  );
}
