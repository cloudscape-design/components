// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { CalendarProps } from '../../calendar/interfaces';
import { DateRangePickerProps } from '../interfaces';

const defaultAmounts: Partial<Record<DateRangePickerProps.TimeUnit, ReadonlyArray<number>>> = {
  minute: [5, 10, 15, 30, 45],
  hour: [1, 2, 3, 6, 12],
  day: [1, 2, 3, 7, 14],
  week: [1, 2, 3, 4, 8],
  month: [1, 2, 3, 6, 12],
};

function getUnits(dateOnly: boolean, granularity: CalendarProps.Granularity): DateRangePickerProps.TimeUnit[] {
  if (granularity === 'month') {
    return ['month'];
  }
  return dateOnly ? ['day', 'week', 'month'] : ['minute', 'hour', 'day', 'week', 'month'];
}

export function getDefaultRelativeOptions(
  dateOnly: boolean,
  granularity: CalendarProps.Granularity
): DateRangePickerProps.RelativeOption[] {
  return getUnits(dateOnly, granularity).flatMap(unit =>
    (defaultAmounts[unit] ?? []).map(amount => ({
      key: `last-${amount}-${amount === 1 ? unit : `${unit}s`}`,
      amount,
      unit,
      type: 'relative',
    }))
  );
}
