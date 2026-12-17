// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { DateRangePickerProps } from '../interfaces';

// An option and a value match by key when both have one, and otherwise by amount and unit.
export function isOptionMatching(
  option: DateRangePickerProps.RelativeOption,
  value: DateRangePickerProps.RelativeValue
) {
  if (option.key && value.key) {
    return option.key === value.key;
  }
  return option.amount === value.amount && option.unit === value.unit;
}

// Identifies an option in the selection state when the builder did not provide a key.
export function getOptionKey({ key, amount, unit }: DateRangePickerProps.RelativeOption) {
  return key ?? `${amount}-${unit}`;
}
