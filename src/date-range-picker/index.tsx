// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
'use client';
import React, { Ref, useEffect, useRef, useState } from 'react';
import clsx from 'clsx';

import { useMergeRefs, useUniqueId, warnOnce } from '@cloudscape-design/component-toolkit/internal';

import Dropdown from '../dropdown/internal';
import { useInternalI18n, useLocale } from '../i18n/context';
import InternalIcon from '../icon/internal';
import { getBaseProps } from '../internal/base-component';
import AvailableWidthSensor from '../internal/components/available-width-sensor';
import ButtonTrigger from '../internal/components/button-trigger';
import { useFormFieldContext } from '../internal/context/form-field-context';
import ResetContextsForModal from '../internal/context/reset-contexts-for-modal.js';
import { fireNonCancelableEvent } from '../internal/events';
import checkControlled from '../internal/hooks/check-controlled';
import useForwardFocus from '../internal/hooks/forward-focus';
import useBaseComponent from '../internal/hooks/use-base-component';
import { useFitsInline } from '../internal/hooks/use-fits-inline';
import { useFocusTracker } from '../internal/hooks/use-focus-tracker';
import { useMobile } from '../internal/hooks/use-mobile';
import { usePrevious } from '../internal/hooks/use-previous';
import { isDevelopment } from '../internal/is-development.js';
import { KeyCode } from '../internal/keycode';
import { applyDisplayName } from '../internal/utils/apply-display-name';
import { formatDateTimeWithOffset } from '../internal/utils/date-time/format-date-time-with-offset';
import { normalizeLocale } from '../internal/utils/locale';
import { joinStrings } from '../internal/utils/strings/join-strings';
import { DateRangePickerDropdown } from './dropdown';
import { InlineRelativeOptions } from './inline-relative-options';
import { getOptionValue, isOptionSelected } from './inline-relative-options/utils';
import { DateRangePickerProps } from './interfaces';
import { normalizeTimeOffset } from './time-offset';
import { formatInitialValue, formatValue } from './utils';

import styles from './styles.css.js';
import testutilStyles from './test-classes/styles.css.js';

export { DateRangePickerProps };

function renderDateRange({
  locale,
  range,
  placeholder = '',
  formatRelativeRange,
  absoluteFormat,
  hideTimeOffset,
  timeOffset,
}: {
  locale?: string;
  range: null | DateRangePickerProps.Value;
  placeholder?: string;
  formatRelativeRange: DateRangePickerProps.I18nStrings['formatRelativeRange'];
  absoluteFormat: DateRangePickerProps.AbsoluteFormat;
  hideTimeOffset?: boolean;
  timeOffset: { startDate?: number; endDate?: number };
}) {
  const firstPart = range
    ? range.type === 'relative'
      ? (formatRelativeRange?.(range) ?? '')
      : formatDateTimeWithOffset({
          date: range.startDate,
          timeOffset: timeOffset.startDate,
          hideTimeOffset,
          format: absoluteFormat,
          locale,
        })
    : placeholder;

  const secondPart =
    range?.type === 'absolute'
      ? formatDateTimeWithOffset({
          date: range.endDate,
          timeOffset: timeOffset.endDate,
          hideTimeOffset,
          format: absoluteFormat,
          locale,
        })
      : '';

  return (
    <span className={(!range && styles['label-text']) || undefined} aria-disabled={!range}>
      <span className={range?.type === 'absolute' ? styles['label-token-nowrap'] : undefined}>{firstPart}</span>
      <span>{secondPart && ' — '}</span>
      <span className={styles['label-token-nowrap']}>{secondPart}</span>
    </span>
  );
}

const DateRangePicker = React.forwardRef(
  (
    {
      locale = '',
      startOfWeek,
      isDateEnabled = () => true,
      dateDisabledReason,
      value,
      placeholder,
      readOnly = false,
      disabled = false,
      onChange,
      onBlur,
      onFocus,
      relativeOptions = [],
      inlineRelativeOptions = [],
      i18nStrings,
      isValidRange = () => ({ valid: true }),
      showClearButton = true,
      dateOnly = false,
      ariaLabel,
      timeOffset,
      getTimeOffset,
      timeInputFormat = 'hh:mm:ss',
      dateInputFormat = 'slashed',
      expandToViewport = false,
      rangeSelectorMode = 'default',
      customAbsoluteRangeControl,
      absoluteFormat = 'iso',
      hideTimeOffset,
      customRelativeRangeUnits,
      renderRelativeRangeContent,
      granularity = 'day',
      absoluteMultiGridStartPeriod = 'auto',
      renderTriggerContent,
      ...rest
    }: DateRangePickerProps,
    ref: Ref<DateRangePickerProps.Ref>
  ) => {
    const { __internalRootRef } = useBaseComponent('DateRangePicker', {
      props: {
        absoluteFormat,
        dateOnly,
        expandToViewport,
        rangeSelectorMode,
        readOnly,
        showClearButton,
        timeInputFormat,
        dateInputFormat,
        hideTimeOffset,
        granularity,
      },
      metadata: {
        hasDisabledReasons: Boolean(dateDisabledReason),
        hasInlineRelativeOptions: inlineRelativeOptions.length > 0,
      },
    });
    const isMonthOnly = granularity === 'month';
    const hideTime = dateOnly || isMonthOnly;
    checkControlled('DateRangePicker', 'value', value, 'onChange', onChange);

    const normalizedTimeOffset = hideTime
      ? { startDate: undefined, endDate: undefined }
      : normalizeTimeOffset(value, getTimeOffset, timeOffset);
    value = formatInitialValue(value, dateOnly, isMonthOnly, normalizedTimeOffset);

    const baseProps = getBaseProps(rest);
    const ariaLabelId = useUniqueId('date-range-picker-arialabel-');
    const {
      invalid,
      warning,
      controlId,
      ariaDescribedby,
      ariaLabelledby: contextAriaLabelledby,
    } = useFormFieldContext({
      ariaLabelledby: rest.ariaLabelledby ?? i18nStrings?.ariaLabelledby,
      ariaDescribedby: rest.ariaDescribedby ?? i18nStrings?.ariaDescribedby,
      ...rest,
    });
    const ariaLabelledby = joinStrings(contextAriaLabelledby, ariaLabelId);

    const isSingleGrid = useMobile();

    const hasInlineOptions = rangeSelectorMode !== 'absolute-only' && inlineRelativeOptions.length > 0;
    const showInlineOptions = hasInlineOptions && value?.type !== 'absolute';
    const {
      availableWidth: inlineOptionsAvailableWidth,
      sensorRef: inlineOptionsSensorRef,
      ghostRef: inlineOptionsGhostRef,
    } = useFitsInline<HTMLDivElement>(showInlineOptions);

    const triggerRef = useRef<HTMLButtonElement | null>(null);
    useForwardFocus(ref, triggerRef);

    const rootRef = useRef<HTMLDivElement>(null);
    const dropdownId = useUniqueId('date-range-picker-dropdown');
    const triggerContentId = useUniqueId('date-range-picker-trigger');

    useFocusTracker({ rootRef, onBlur, onFocus });

    const [dropdownRequestedOpen, setIsDropDownOpen] = useState(false);
    const isDropDownOpen = !disabled && dropdownRequestedOpen;

    useEffect(() => {
      if (disabled) {
        setIsDropDownOpen(false);
      }
    }, [disabled]);

    const contextLocale = useLocale();
    const normalizedLocale = normalizeLocale('DateRangePicker', locale || contextLocale);

    // The trigger is replaced when the value switches between absolute and relative with inline options, so the focus
    // is restored once the new trigger is rendered.
    const shouldRestoreTriggerFocus = useRef(false);
    useEffect(() => {
      if (shouldRestoreTriggerFocus.current) {
        triggerRef.current?.focus();
        shouldRestoreTriggerFocus.current = false;
      }
    });

    const closeDropdown = (focusTrigger = false) => {
      shouldRestoreTriggerFocus.current = focusTrigger && isDropDownOpen;
      setIsDropDownOpen(false);
      if (focusTrigger) {
        triggerRef.current?.focus();
      }
    };

    const onWrapperKeyDownHandler = (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.keyCode === KeyCode.escape) {
        if (isDropDownOpen) {
          event.stopPropagation();
        }
        closeDropdown(true);
      }
    };

    const onClear = () => {
      fireNonCancelableEvent(onChange, { value: null });
    };

    const onApply = (newValue: null | DateRangePickerProps.Value): DateRangePickerProps.ValidationResult => {
      const formattedValue = formatValue(newValue, {
        dateOnly,
        monthOnly: isMonthOnly,
        timeOffset: hideTime
          ? { startDate: undefined, endDate: undefined }
          : normalizeTimeOffset(newValue, getTimeOffset, timeOffset),
      });

      const validationResult = isValidRange(formattedValue);
      if (validationResult?.valid === false) {
        return validationResult;
      }

      if (isDevelopment) {
        if (newValue?.type === 'absolute') {
          const [startDateWithoutTime] = newValue.startDate.split('T');
          const [endDateWithoutTime] = newValue.endDate.split('T');
          if (!startDateWithoutTime || !endDateWithoutTime) {
            warnOnce(
              'DateRangePicker',
              'You have provided an `isValidRange` prop that did not catch a missing start or end date.'
            );
          }
        }
      }
      fireNonCancelableEvent(onChange, { value: formattedValue });
      return validationResult || { valid: true };
    };

    const prevDateOnly = usePrevious(dateOnly);
    useEffect(() => {
      if (prevDateOnly !== undefined && prevDateOnly !== dateOnly) {
        warnOnce(
          'DateRangePicker',
          `The provided \`dateOnly\` flag has been changed from "${prevDateOnly}" to "${dateOnly}" which can lead to unexpected value format. Consider using separate components.`
        );
      }
    }, [prevDateOnly, dateOnly]);

    if (value && value.type !== 'absolute' && value.type !== 'relative') {
      warnOnce('DateRangePicker', 'You provided an invalid value. Reverting back to default.');
      value = null;
    }

    if (
      (value?.type === 'absolute' && rangeSelectorMode === 'relative-only') ||
      (value?.type === 'relative' && rangeSelectorMode === 'absolute-only')
    ) {
      warnOnce(
        'DateRangePicker',
        'The provided value does not correspond to the current range selector mode. Reverting back to default.'
      );
      value = null;
    }

    const i18n = useInternalI18n('date-range-picker');
    const formatRelativeRange = i18n(
      'i18nStrings.formatRelativeRange',
      i18nStrings?.formatRelativeRange,
      format =>
        ({ amount, unit }) =>
          format({ amount, unit })
    );

    const formatRelativeRangeInline = i18n(
      'i18nStrings.formatRelativeRangeInline',
      i18nStrings?.formatRelativeRangeInline,
      format =>
        ({ amount, unit }) =>
          format({ amount, unit })
    );
    const formatRelativeRangeShort = i18n(
      'i18nStrings.formatRelativeRangeShort',
      i18nStrings?.formatRelativeRangeShort,
      format => range =>
        format({ unit: range.unit, amount: range.amount, range: formatRelativeRangeInline?.(range) ?? '' })
    );
    const customTriggerLabel = i18n(
      'i18nStrings.customRelativeRangeTriggerLabel',
      i18nStrings?.customRelativeRangeTriggerLabel
    );
    if (isDevelopment) {
      if (!formatRelativeRange && rangeSelectorMode !== 'absolute-only') {
        warnOnce(
          'DateRangePicker',
          'A function for i18nStrings.formatRelativeRange was not provided. Relative ranges will not be correctly rendered.'
        );
      }
      if (hasInlineOptions) {
        if (!formatRelativeRangeInline) {
          warnOnce(
            'DateRangePicker',
            'A function for i18nStrings.formatRelativeRangeInline was not provided. Inline relative options will not be correctly rendered.'
          );
        }
        if (!formatRelativeRangeShort) {
          warnOnce(
            'DateRangePicker',
            'A function for i18nStrings.formatRelativeRangeShort was not provided. Relative ranges will not be correctly rendered in the trigger when inline relative options are used.'
          );
        }
        if (!customTriggerLabel) {
          warnOnce(
            'DateRangePicker',
            'A string for i18nStrings.customRelativeRangeTriggerLabel was not provided. The trigger will not be correctly rendered when inline relative options are used.'
          );
        }
        inlineRelativeOptions.forEach(option => {
          const validationResult = isValidRange(getOptionValue(option));
          if (validationResult?.valid === false) {
            warnOnce(
              'DateRangePicker',
              `The inline relative option "${option.amount} ${option.unit}" is rejected by \`isValidRange\` with the message "${validationResult.errorMessage}". Inline relative options are applied without validation, so they must be valid.`
            );
          }
        });
      }
    }
    const isInlineOptionSelected =
      hasInlineOptions && inlineRelativeOptions.some(option => isOptionSelected(option, value));
    const isCustomLabelShown = hasInlineOptions && (isInlineOptionSelected || !value);
    const isRelativeRangeOutsideInlineOptions =
      hasInlineOptions && value?.type === 'relative' && !isInlineOptionSelected;

    const formattedDate = isCustomLabelShown ? (
      <>{customTriggerLabel}</>
    ) : (
      renderDateRange({
        locale: normalizedLocale,
        range: value,
        placeholder,
        formatRelativeRange: hasInlineOptions ? formatRelativeRangeShort : formatRelativeRange,
        absoluteFormat,
        hideTimeOffset: hideTime || hideTimeOffset,
        timeOffset: normalizedTimeOffset,
      })
    );

    const groupProps = {
      id: controlId,
      role: 'group',
      'aria-labelledby': ariaLabelledby,
      'aria-describedby': ariaDescribedby,
      'aria-invalid': invalid ? ('true' as const) : undefined,
    };

    const triggerLabelProps = showInlineOptions
      ? { ariaLabelledby: triggerContentId }
      : { id: controlId, ariaLabelledby: joinStrings(ariaLabelledby, triggerContentId), ariaDescribedby };

    const renderTrigger = (isGhost: boolean, tabIndex?: number, collapsed = false) => {
      const text = (
        <span
          id={isGhost ? undefined : triggerContentId}
          className={collapsed ? styles['trigger-text-collapsed'] : undefined}
        >
          {formattedDate}
        </span>
      );
      const icon = (
        <span
          className={clsx(
            styles['icon-wrapper'],
            hasInlineOptions && styles['icon-wrapper-end'],
            collapsed && styles['icon-wrapper-only']
          )}
        >
          <InternalIcon name="calendar" variant={disabled || readOnly ? 'disabled' : 'normal'} />
        </span>
      );
      return (
        <ButtonTrigger
          ref={isGhost ? undefined : triggerRef}
          {...(!isGhost && triggerLabelProps)}
          invalid={invalid}
          warning={warning}
          className={clsx(!isGhost && testutilStyles.label, styles.label, {
            [styles['label-enabled']]: !readOnly && !disabled,
            [styles['label-in-inline-options']]: showInlineOptions,
          })}
          hideCaret={true}
          isInParentBorder={showInlineOptions}
          tabIndex={isGhost ? -1 : tabIndex}
          onClick={isGhost ? undefined : () => setIsDropDownOpen(open => (showInlineOptions ? !open : true))}
          disabled={disabled}
          readOnly={readOnly}
          ariaHasPopup="dialog"
          groupedControlProps={
            showInlineOptions
              ? {
                  position: 'last',
                  direction: 'horizontal',
                  validation: invalid ? 'error' : warning ? 'warning' : null,
                }
              : undefined
          }
        >
          {renderTriggerContent ? (
            <div id={isGhost ? undefined : triggerContentId}>
              {renderTriggerContent({
                formattedDate,
              })}
            </div>
          ) : (
            <span className={clsx(styles['trigger-flexbox'], hasInlineOptions && styles['trigger-flexbox-end-icon'])}>
              {hasInlineOptions ? (
                <>
                  {text}
                  {icon}
                </>
              ) : (
                <>
                  {icon}
                  {text}
                </>
              )}
            </span>
          )}
        </ButtonTrigger>
      );
    };
    const onSelectInlineOption = (option: DateRangePickerProps.InlineRelativeOption) => {
      setIsDropDownOpen(false);
      fireNonCancelableEvent(onChange, { value: getOptionValue(option) });
    };
    const mergedRef = useMergeRefs(rootRef, __internalRootRef);
    const referrerId = useUniqueId();

    return (
      <div
        {...baseProps}
        ref={mergedRef}
        className={clsx(
          baseProps.className,
          styles.root,
          testutilStyles.root,
          hasInlineOptions && styles['root-inline-options'],
          absoluteFormat === 'long-localized' && !dateOnly && !isMonthOnly && styles.wide
        )}
        onKeyDown={onWrapperKeyDownHandler}
      >
        {showInlineOptions && <AvailableWidthSensor ref={inlineOptionsSensorRef} />}
        <Dropdown
          stretchHeight={true}
          scrollable={false}
          open={isDropDownOpen}
          onOutsideClick={() => closeDropdown()}
          trigger={
            showInlineOptions ? (
              <InlineRelativeOptions
                options={inlineRelativeOptions}
                value={value}
                disabled={disabled}
                readOnly={readOnly}
                invalid={!!invalid}
                warning={!!warning}
                availableWidth={inlineOptionsAvailableWidth}
                ghostRef={inlineOptionsGhostRef}
                toolbarLabel={i18n('i18nStrings.inlineRelativeOptionsLabel', i18nStrings?.inlineRelativeOptionsLabel)}
                formatShort={formatRelativeRangeInline}
                formatLong={formatRelativeRange}
                onSelect={onSelectInlineOption}
                collapsibleTrigger={!renderTriggerContent && (value === null || isInlineOptionSelected)}
                groupProps={groupProps}
                triggerRef={triggerRef}
                triggerClassName={clsx({
                  [styles['trigger-box-selected']]: isRelativeRangeOutsideInlineOptions && !disabled,
                  [styles['trigger-box-hoverable']]: !isRelativeRangeOutsideInlineOptions && !disabled && !readOnly,
                })}
                renderTrigger={renderTrigger}
              />
            ) : (
              renderTrigger(false)
            )
          }
          expandToViewport={expandToViewport}
          dropdownId={dropdownId}
          triggerId={referrerId}
          content={
            /* Reset form field context to prevent a wrapper form field from labelling all inputs inside the dropdown. */
            <ResetContextsForModal>
              {isDropDownOpen && (
                <DateRangePickerDropdown
                  startOfWeek={startOfWeek}
                  locale={normalizedLocale}
                  isSingleGrid={isSingleGrid}
                  onOutsideClick={() => closeDropdown(true)}
                  value={value}
                  showClearButton={showClearButton}
                  isDateEnabled={isDateEnabled}
                  dateDisabledReason={dateDisabledReason}
                  i18nStrings={i18nStrings}
                  onClear={onClear}
                  onApply={onApply}
                  getTimeOffset={getTimeOffset}
                  timeOffset={timeOffset}
                  relativeOptions={relativeOptions}
                  isValidRange={isValidRange}
                  dateOnly={dateOnly}
                  absoluteFormat={absoluteFormat}
                  timeInputFormat={timeInputFormat}
                  dateInputFormat={dateInputFormat}
                  rangeSelectorMode={rangeSelectorMode}
                  ariaLabelledby={ariaLabelledby}
                  ariaDescribedby={ariaDescribedby}
                  customAbsoluteRangeControl={customAbsoluteRangeControl}
                  customRelativeRangeUnits={customRelativeRangeUnits}
                  renderRelativeRangeContent={renderRelativeRangeContent}
                  granularity={granularity}
                  referrerId={referrerId}
                  absoluteMultiGridStartPeriod={absoluteMultiGridStartPeriod}
                />
              )}
            </ResetContextsForModal>
          }
        />
        <div id={ariaLabelId} hidden={true}>
          {ariaLabel || i18nStrings?.ariaLabel}
        </div>
      </div>
    );
  }
);

applyDisplayName(DateRangePicker, 'DateRangePicker');
export default DateRangePicker;
