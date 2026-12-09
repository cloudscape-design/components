// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

import {
  DateRangePicker,
  DateRangePickerProps,
  FormField,
  SegmentedControl,
  Select,
  SpaceBetween,
  Toggle,
} from '~components';

import { useAppContext } from '../app/app-context';
import { SimplePage } from '../app/templates';
import { Settings, useDateRangePickerSettings } from './common';

const inlineRelativeOptions: ReadonlyArray<DateRangePickerProps.InlineRelativeOption> = [
  { key: 'last-5-minutes', amount: 5, unit: 'minute' },
  { key: 'last-30-minutes', amount: 30, unit: 'minute' },
  { key: 'last-1-hour', amount: 1, unit: 'hour', priority: 1 },
  { key: 'last-3-hours', amount: 3, unit: 'hour' },
  { key: 'last-12-hours', amount: 12, unit: 'hour' },
  { key: 'last-1-day', amount: 1, unit: 'day', priority: 1 },
  { key: 'last-1-week', amount: 1, unit: 'week', priority: 1 },
];

const widthOptions = [320, 480, 640, 800, 1200].map(width => ({ id: String(width), text: `${width}px` }));

// The value of each option is the offset from UTC in minutes, as the time offset of the date range picker.
const timeZoneOptions = [
  { value: '0', label: 'UTC' },
  { value: '-300', label: 'America/New_York (UTC-05:00)' },
  { value: '60', label: 'Europe/Berlin (UTC+01:00)' },
  { value: '540', label: 'Asia/Tokyo (UTC+09:00)' },
];

export default function InlineRelativeOptionsPage() {
  const { urlParams, setUrlParams } = useAppContext<'containerWidth' | 'timeZoneSelector'>();
  const containerWidth = Number(urlParams.containerWidth) || 800;
  const timeZoneSelector = urlParams.timeZoneSelector === true;
  const { props, settings, setSettings } = useDateRangePickerSettings({
    hasValue: false,
    relativeOptionsLayout: 'grid',
  });

  const dateRangePicker = (
    <FormField label="Time range">
      <DateRangePicker {...props} inlineRelativeOptions={inlineRelativeOptions} relativeOptions={undefined} />
    </FormField>
  );

  return (
    <SimplePage
      title="Date range picker: inline relative options"
      settings={
        <SpaceBetween size="l">
          <Settings settings={settings} setSettings={setSettings} />
          <FormField label="Container width">
            <SegmentedControl
              selectedId={String(containerWidth)}
              options={widthOptions}
              onChange={({ detail }) => setUrlParams({ containerWidth: detail.selectedId })}
            />
          </FormField>
          <Toggle
            checked={timeZoneSelector}
            onChange={({ detail }) => setUrlParams({ timeZoneSelector: detail.checked })}
          >
            Time zone selector
          </Toggle>
        </SpaceBetween>
      }
      screenshotArea={{}}
    >
      <div style={{ inlineSize: containerWidth, maxInlineSize: '100%', border: '1px dashed #7d8998', padding: 8 }}>
        {timeZoneSelector ? (
          <SpaceBetween direction="horizontal" size="xs">
            {dateRangePicker}
            <FormField label="Time zone">
              <Select
                options={timeZoneOptions}
                selectedOption={timeZoneOptions.find(option => option.value === String(settings.timeOffset)) ?? null}
                placeholder="Custom offset"
                onChange={({ detail }) => setSettings({ timeOffset: Number(detail.selectedOption.value) })}
              />
            </FormField>
          </SpaceBetween>
        ) : (
          dateRangePicker
        )}
      </div>
    </SimplePage>
  );
}
