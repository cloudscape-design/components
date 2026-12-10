// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { DateRangePickerProps } from '../interfaces';

// Identifies an option in the selection state when the builder did not provide a key.
export function getOptionKey({ key, amount, unit }: DateRangePickerProps.RelativeOption) {
  return key ?? `${amount}-${unit}`;
}
