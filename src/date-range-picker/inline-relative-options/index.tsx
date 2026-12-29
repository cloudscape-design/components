// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useRef } from 'react';
import clsx from 'clsx';

import { useMergeRefs, useSingleTabStopNavigation } from '@cloudscape-design/component-toolkit/internal';

import InternalNavigableGroup from '../../navigable-group/internal';
import { DateRangePickerProps } from '../interfaces';
import { MEASURE_ATTRIBUTE, useVisibleOptions } from './use-visible-options';
import { isOptionSelected } from './utils';

import testutilStyles from '../test-classes/styles.css.js';
import styles from './styles.css.js';

const INDEX_ATTRIBUTE = 'data-awsui-inline-option-index';
const TRIGGER_KEY = 'trigger';

interface InlineRelativeOptionsProps {
  options: ReadonlyArray<DateRangePickerProps.InlineRelativeOption>;
  value: null | DateRangePickerProps.Value;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  warning: boolean;
  toolbarLabel?: string;
  // The measurements of the sensor and of the ghost, from `useFitsInline`. The sensor must be outside of the dropdown.
  availableWidth: null | number;
  ghostWidth: null | number;
  ghostRef: React.Ref<HTMLDivElement>;
  formatShort?: (value: DateRangePickerProps.RelativeValue) => string;
  formatLong?: (value: DateRangePickerProps.RelativeValue) => string;
  onSelect: (option: DateRangePickerProps.InlineRelativeOption) => void;
  // Whether the trigger can show only its icon, as the last resort when there is no space.
  collapsibleTrigger: boolean;
  triggerRef: React.RefObject<HTMLElement>;
  triggerClassName?: string;
  renderTrigger: (isGhost: boolean, tabIndex?: number, collapsed?: boolean) => React.ReactNode;
}

export function InlineRelativeOptions({
  options,
  value,
  disabled,
  readOnly,
  invalid,
  warning,
  toolbarLabel,
  availableWidth,
  ghostWidth,
  ghostRef,
  formatShort,
  formatLong,
  onSelect,
  collapsibleTrigger,
  triggerRef,
  triggerClassName,
  renderTrigger,
}: InlineRelativeOptionsProps) {
  const selectedIndex = options.findIndex(option => isOptionSelected(option, value));
  const {
    indexes: visibleIndexes,
    triggerCollapsed,
    ghostElementRef,
  } = useVisibleOptions({
    priorities: options.map(option => option.priority ?? 0),
    selectedIndex,
    collapsibleTrigger,
    availableWidth,
    ghostWidth,
  });
  const mergedGhostRef = useMergeRefs(ghostElementRef, ghostRef);
  const getRelativeValue = (option: DateRangePickerProps.InlineRelativeOption): DateRangePickerProps.RelativeValue => ({
    type: 'relative',
    amount: option.amount,
    unit: option.unit,
  });
  // The container draws the border around the options and the trigger, which are fused.
  const containerClassName = clsx(
    styles.container,
    invalid && styles['container-invalid'],
    warning && !invalid && styles['container-warning'],
    disabled && styles['container-disabled'],
    readOnly && !disabled && styles['container-readonly']
  );

  return (
    <div className={styles.row}>
      <div role="toolbar" aria-label={toolbarLabel} className={containerClassName}>
        <InternalNavigableGroup getItemKey={element => element.getAttribute(INDEX_ATTRIBUTE) ?? TRIGGER_KEY}>
          {visibleIndexes.map(index => (
            <InlineRelativeOption
              key={index}
              index={index}
              selected={index === selectedIndex}
              disabled={disabled}
              readOnly={readOnly}
              text={formatShort?.(getRelativeValue(options[index]))}
              ariaLabel={formatLong?.(getRelativeValue(options[index]))}
              onSelect={() => onSelect(options[index])}
            />
          ))}
          <div className={clsx(styles['trigger-slot'], triggerClassName)}>
            <NavigableTrigger triggerRef={triggerRef} collapsed={triggerCollapsed} renderTrigger={renderTrigger} />
          </div>
        </InternalNavigableGroup>
      </div>
      <div className={styles['ghost-anchor']}>
        <div ref={mergedGhostRef} className={styles.ghost} aria-hidden="true">
          <div {...{ [MEASURE_ATTRIBUTE]: 'container' }} className={containerClassName}>
            <div {...{ [MEASURE_ATTRIBUTE]: 'box' }} className={styles.box}>
              {options.map((option, index) => (
                <span key={index} className={styles.option}>
                  {formatShort?.(getRelativeValue(option))}
                </span>
              ))}
            </div>
            <div {...{ [MEASURE_ATTRIBUTE]: 'trigger' }} className={styles['trigger-slot']}>
              {renderTrigger(true)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// The trigger is part of the single tab stop of the options, so it is navigable with the arrow keys.
function NavigableTrigger({
  triggerRef,
  collapsed,
  renderTrigger,
}: Pick<InlineRelativeOptionsProps, 'triggerRef' | 'renderTrigger'> & { collapsed: boolean }) {
  const { tabIndex } = useSingleTabStopNavigation(triggerRef);
  return <>{renderTrigger(false, tabIndex, collapsed)}</>;
}

interface InlineRelativeOptionProps {
  index: number;
  selected: boolean;
  disabled: boolean;
  readOnly: boolean;
  text?: string;
  ariaLabel?: string;
  onSelect: () => void;
}

function InlineRelativeOption({
  index,
  selected,
  disabled,
  readOnly,
  text,
  ariaLabel,
  onSelect,
}: InlineRelativeOptionProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const { tabIndex } = useSingleTabStopNavigation(ref);
  return (
    <button
      ref={ref}
      {...{ [INDEX_ATTRIBUTE]: index }}
      type="button"
      tabIndex={tabIndex}
      className={clsx(styles.option, testutilStyles['inline-relative-option'], selected && styles.selected)}
      aria-pressed={selected}
      aria-label={ariaLabel}
      aria-disabled={readOnly ? true : undefined}
      disabled={disabled}
      onClick={() => {
        // Some browsers don't focus a button when clicking it, which leaves the focus in the dropdown that closes.
        ref.current?.focus();
        if (!readOnly) {
          onSelect();
        }
      }}
    >
      {text}
    </button>
  );
}
