// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useEffect, useRef } from 'react';
import clsx from 'clsx';

import {
  SingleTabStopNavigationAPI,
  SingleTabStopNavigationProvider,
  useMergeRefs,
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
  const navigationAPI = useRef<SingleTabStopNavigationAPI>(null);
  const focusedOption = useRef<HTMLInputElement | null>(null);

  // The inputs of the options by row and column, in display order.
  const inputs = useRef<Array<Array<HTMLInputElement | null>>>([]);

  const setInput = (row: number, column: number, input: HTMLInputElement | null) => {
    inputs.current[row] = inputs.current[row] ?? [];
    inputs.current[row][column] = input;
  };

  const getInputRows = () =>
    inputs.current
      .map(row => row.filter((input): input is HTMLInputElement => input !== null))
      .filter(row => row.length > 0);

  const getNextFocusTarget = () => {
    const allInputs = getInputRows().flat();
    return (
      allInputs.find(input => input === focusedOption.current) ??
      allInputs.find(input => input.checked) ??
      allInputs[0] ??
      null
    );
  };

  // The tab stop is the focused option, else the selected one, else the first. It is only recomputed on request,
  // and the selection can change without a focus event, so request it after every render.
  useEffect(() => {
    navigationAPI.current?.updateFocusTarget();
  });

  const onFocus = (event: React.FocusEvent) => {
    focusedOption.current = event.target as HTMLInputElement;
    navigationAPI.current?.updateFocusTarget();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const inputRows = getInputRows();
    const rowIndex = inputRows.findIndex(row => row.includes(event.target as HTMLInputElement));
    if (rowIndex === -1 || !isEventLike(event)) {
      return;
    }
    const columnIndex = inputRows[rowIndex].indexOf(event.target as HTMLInputElement);

    const moveTo = (row: number, column: number) => {
      event.preventDefault();
      const targetRow = inputRows[Math.min(Math.max(row, 0), inputRows.length - 1)];
      targetRow[Math.min(Math.max(column, 0), targetRow.length - 1)].focus();
    };

    handleKey(event, {
      onInlineStart: () => moveTo(rowIndex, columnIndex - 1),
      onInlineEnd: () => moveTo(rowIndex, columnIndex + 1),
      onBlockStart: () => moveTo(rowIndex - 1, columnIndex),
      onBlockEnd: () => moveTo(rowIndex + 1, columnIndex),
      onHome: () => (event.ctrlKey ? moveTo(0, 0) : moveTo(rowIndex, 0)),
      onEnd: () => (event.ctrlKey ? moveTo(inputRows.length - 1, Infinity) : moveTo(rowIndex, Infinity)),
    });
  };

  const rows = units
    .map(unit => ({ unit, options: options.filter(option => option.unit === unit) }))
    .filter(row => row.options.length > 0);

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
    <SingleTabStopNavigationProvider
      ref={navigationAPI}
      navigationActive={true}
      getNextFocusTarget={getNextFocusTarget}
    >
      <div
        role="radiogroup"
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedby}
        className={clsx(styles['options-grid'], stacked && styles['options-grid-stacked'])}
        onFocus={onFocus}
        onKeyDown={onKeyDown}
      >
        {rows.map((row, rowIndex) => (
          <React.Fragment key={row.unit}>
            <span className={styles['options-grid-heading']}>{formatUnit?.(row.unit, NaN)}</span>
            <div
              className={styles['options-grid-row']}
              style={{ '--awsui-internal-options-grid-columns': columns } as React.CSSProperties}
            >
              {row.options.map((option, columnIndex) => (
                <RelativeOptionsGridOption
                  key={getOptionKey(option)}
                  inputRef={input => setInput(rowIndex, columnIndex, input)}
                  name={name}
                  amount={option.amount}
                  unit={option.unit}
                  ariaLabel={formatRelativeRange?.(option)}
                  selected={getOptionKey(option) === selectedKey}
                  onSelect={() => onSelect(option)}
                />
              ))}
            </div>
          </React.Fragment>
        ))}
      </div>
    </SingleTabStopNavigationProvider>
  );
}

interface RelativeOptionsGridOptionProps {
  inputRef: React.Ref<HTMLInputElement>;
  name: string;
  amount: number;
  unit: DateRangePickerProps.TimeUnit;
  ariaLabel?: string;
  selected: boolean;
  onSelect: () => void;
}

function RelativeOptionsGridOption({
  inputRef,
  name,
  amount,
  unit,
  ariaLabel,
  selected,
  onSelect,
}: RelativeOptionsGridOptionProps) {
  const ref = useRef<HTMLInputElement>(null);
  const mergedRef = useMergeRefs(ref, inputRef);
  const { tabIndex } = useSingleTabStopNavigation(ref);
  return (
    <div className={clsx(styles['options-grid-option'], selected && styles['options-grid-option-selected'])}>
      <input
        ref={mergedRef}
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
