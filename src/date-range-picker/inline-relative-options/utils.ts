// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { DateRangePickerProps } from '../interfaces';

export function isOptionSelected(
  option: DateRangePickerProps.InlineRelativeOption,
  value: null | DateRangePickerProps.Value
): boolean {
  if (value?.type !== 'relative') {
    return false;
  }
  if (option.key !== undefined && value.key !== undefined) {
    return option.key === value.key;
  }
  return option.amount === value.amount && option.unit === value.unit;
}

export function getOptionValue(option: DateRangePickerProps.InlineRelativeOption): DateRangePickerProps.RelativeValue {
  const { amount, unit, key } = option;
  return key === undefined ? { type: 'relative', amount, unit } : { type: 'relative', amount, unit, key };
}

export interface InlineOptionsMeasurements {
  optionWidths: ReadonlyArray<number>;
  // The width of the bordered container, besides the options and the trigger.
  extraWidth: number;
  triggerWidth: number;
}

export interface VisibleOptions {
  indexes: number[];
  triggerCollapsed: boolean;
}

/**
 * Returns the indexes of the options to display, and whether the trigger shows only its icon.
 *
 * The options with the same priority are displayed or hidden together, the ones with the lowest priority first.
 * The group with the selected option is always displayed, and so is the group with the highest priority when there is
 * no selected option. When even that group does not fit, a single option is displayed: the selected one, or else the
 * first one of the group with the highest priority. As the last resort, a trigger that only holds the "Custom" label
 * (`collapsibleTrigger`) shows only its icon.
 */
export function getVisibleOptions({
  priorities,
  selectedIndex,
  measurements,
  availableWidth,
  collapsibleTrigger,
}: {
  priorities: ReadonlyArray<number>;
  selectedIndex: number;
  measurements: null | InlineOptionsMeasurements;
  availableWidth: null | number;
  collapsibleTrigger: boolean;
}): VisibleOptions {
  const allIndexes = priorities.map((_, index) => index);
  if (!measurements || availableWidth === null || allIndexes.length === 0) {
    return { indexes: allIndexes, triggerCollapsed: false };
  }
  const groups = Array.from(new Set(priorities)).sort((a, b) => b - a);
  const getIndexes = (groupsCount: number) => {
    const visiblePriorities = groups.slice(0, groupsCount);
    if (selectedIndex !== -1) {
      visiblePriorities.push(priorities[selectedIndex]);
    }
    return allIndexes.filter(index => visiblePriorities.includes(priorities[index]));
  };
  const getRequiredWidth = (indexes: number[], triggerWidth: number) =>
    indexes.reduce((sum, index) => sum + measurements.optionWidths[index], 0) + measurements.extraWidth + triggerWidth;
  // `-1` tolerance avoids flipping on sub-pixel rounding.
  const fits = (indexes: number[], triggerWidth: number) =>
    getRequiredWidth(indexes, triggerWidth) - 1 <= availableWidth;

  let groupsCount = groups.length;
  const minGroupsCount = selectedIndex === -1 ? 1 : 0;
  while (groupsCount > minGroupsCount && !fits(getIndexes(groupsCount), measurements.triggerWidth)) {
    groupsCount--;
  }
  const indexes = getIndexes(groupsCount);
  if (fits(indexes, measurements.triggerWidth)) {
    return { indexes, triggerCollapsed: false };
  }
  const singleIndex = selectedIndex !== -1 ? selectedIndex : allIndexes.find(index => priorities[index] === groups[0])!;
  return {
    indexes: [singleIndex],
    triggerCollapsed: collapsibleTrigger && !fits([singleIndex], measurements.triggerWidth),
  };
}
