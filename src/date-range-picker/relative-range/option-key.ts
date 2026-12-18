// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { DateRangePickerProps } from '../interfaces';

// An option and a value match by key, or by amount and unit when neither has a key.
export function isOptionMatching(
  option: DateRangePickerProps.RelativeOption,
  value: DateRangePickerProps.RelativeValue
) {
  if (option.key !== undefined || value.key !== undefined) {
    return option.key === value.key;
  }
  return option.amount === value.amount && option.unit === value.unit;
}

// Identifies an option in the selection state when no key was provided.
export function getOptionKey({ key, amount, unit }: DateRangePickerProps.RelativeOption) {
  return key ?? `${amount}-${unit}`;
}

// The options without key that have the same amount and unit as a previous option are the same option,
// so they are removed to keep the identity of every option unique.
export function removeDuplicateKeylessOptions(options: ReadonlyArray<DateRangePickerProps.RelativeOption>) {
  return options.filter(
    (option, index) =>
      option.key !== undefined ||
      options.findIndex(other => other.key === undefined && getOptionKey(other) === getOptionKey(option)) === index
  );
}
