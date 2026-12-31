// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { DateRangePickerProps } from '../interfaces';

function getOptions(unit: DateRangePickerProps.TimeUnit, amounts: number[]): DateRangePickerProps.RelativeOption[] {
  return amounts.map(amount => ({ amount, unit, type: 'relative' }));
}

export const defaultRelativeOptions: ReadonlyArray<DateRangePickerProps.RelativeOption> = [
  ...getOptions('minute', [5, 10, 15, 30, 45]),
  ...getOptions('hour', [1, 2, 3, 6, 12]),
  ...getOptions('day', [1, 2, 3, 7, 14]),
  ...getOptions('week', [1, 2, 3, 4, 8]),
  ...getOptions('month', [1, 2, 3, 6, 12]),
];
