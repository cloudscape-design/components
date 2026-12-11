// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

import { DateRangePicker, DateRangePickerProps, FormField, Select, SpaceBetween } from '~components';

import { useAppContext } from '../app/app-context';
import { SimplePage } from '../app/templates';
import { Settings, useDateRangePickerSettings } from './common';

const customRelativeOptions: ReadonlyArray<DateRangePickerProps.RelativeOption> = [
  { key: 'last-5-minutes', amount: 5, unit: 'minute', type: 'relative' },
  { key: 'last-15-minutes', amount: 15, unit: 'minute', type: 'relative' },
  { key: 'last-30-minutes', amount: 30, unit: 'minute', type: 'relative' },
  { key: 'last-45-minutes', amount: 45, unit: 'minute', type: 'relative' },
  { key: 'last-1-hour', amount: 1, unit: 'hour', type: 'relative' },
  { key: 'last-2-hours', amount: 2, unit: 'hour', type: 'relative' },
  { key: 'last-3-hours', amount: 3, unit: 'hour', type: 'relative' },
  { key: 'last-6-hours', amount: 6, unit: 'hour', type: 'relative' },
  { key: 'last-12-hours', amount: 12, unit: 'hour', type: 'relative' },
  { key: 'last-1-day', amount: 1, unit: 'day', type: 'relative' },
  { key: 'last-2-days', amount: 2, unit: 'day', type: 'relative' },
  { key: 'last-7-days', amount: 7, unit: 'day', type: 'relative' },
  { key: 'last-1-week', amount: 1, unit: 'week', type: 'relative' },
  { key: 'last-4-weeks', amount: 4, unit: 'week', type: 'relative' },
  { key: 'last-1-month', amount: 1, unit: 'month', type: 'relative' },
  { key: 'last-6-months', amount: 6, unit: 'month', type: 'relative' },
];

// The longest unit (minutes) has 10 options, so the grid has 10 columns.
const customRelativeOptionsTenColumns: ReadonlyArray<DateRangePickerProps.RelativeOption> = [
  { key: 'last-1-minute', amount: 1, unit: 'minute', type: 'relative' },
  { key: 'last-2-minutes', amount: 2, unit: 'minute', type: 'relative' },
  { key: 'last-5-minutes', amount: 5, unit: 'minute', type: 'relative' },
  { key: 'last-10-minutes', amount: 10, unit: 'minute', type: 'relative' },
  { key: 'last-15-minutes', amount: 15, unit: 'minute', type: 'relative' },
  { key: 'last-20-minutes', amount: 20, unit: 'minute', type: 'relative' },
  { key: 'last-30-minutes', amount: 30, unit: 'minute', type: 'relative' },
  { key: 'last-40-minutes', amount: 40, unit: 'minute', type: 'relative' },
  { key: 'last-45-minutes', amount: 45, unit: 'minute', type: 'relative' },
  { key: 'last-50-minutes', amount: 50, unit: 'minute', type: 'relative' },
  { key: 'last-1-hour', amount: 1, unit: 'hour', type: 'relative' },
  { key: 'last-2-hours', amount: 2, unit: 'hour', type: 'relative' },
  { key: 'last-3-hours', amount: 3, unit: 'hour', type: 'relative' },
  { key: 'last-6-hours', amount: 6, unit: 'hour', type: 'relative' },
  { key: 'last-12-hours', amount: 12, unit: 'hour', type: 'relative' },
  { key: 'last-1-day', amount: 1, unit: 'day', type: 'relative' },
  { key: 'last-2-days', amount: 2, unit: 'day', type: 'relative' },
  { key: 'last-7-days', amount: 7, unit: 'day', type: 'relative' },
  { key: 'last-1-week', amount: 1, unit: 'week', type: 'relative' },
  { key: 'last-4-weeks', amount: 4, unit: 'week', type: 'relative' },
  { key: 'last-1-month', amount: 1, unit: 'month', type: 'relative' },
  { key: 'last-6-months', amount: 6, unit: 'month', type: 'relative' },
];
type RelativeOptionsSource = 'default' | 'custom' | 'custom-10-columns';
const relativeOptionsByValue: Record<
  RelativeOptionsSource,
  ReadonlyArray<DateRangePickerProps.RelativeOption> | undefined
> = {
  default: undefined,
  custom: customRelativeOptions,
  'custom-10-columns': customRelativeOptionsTenColumns,
};
const relativeOptionsSources = [
  { value: 'default' },
  { value: 'custom' },
  { value: 'custom-10-columns', label: 'Custom (10 columns)' },
];
export default function RelativeOptionsGridPage() {
  const { urlParams, setUrlParams } = useAppContext<'relativeOptionsSource'>();
  const relativeOptionsSource = (urlParams.relativeOptionsSource ?? 'default') as RelativeOptionsSource;
  const { props, settings, setSettings } = useDateRangePickerSettings({
    hasValue: false,
    relativeOptionsLayout: 'grid',
  });

  return (
    <SimplePage
      title="Date range picker: relative options grid"
      settings={
        <SpaceBetween size="m" direction="horizontal">
          <Settings settings={settings} setSettings={setSettings} />
          <FormField label="Relative options">
            <Select
              options={relativeOptionsSources}
              selectedOption={relativeOptionsSources.find(o => o.value === relativeOptionsSource) ?? null}
              onChange={({ detail }) => setUrlParams({ relativeOptionsSource: detail.selectedOption.value })}
            />
          </FormField>
        </SpaceBetween>
      }
    >
      <DateRangePicker {...props} relativeOptions={relativeOptionsByValue[relativeOptionsSource]} />
    </SimplePage>
  );
}
