// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

import { useContainerQuery } from '@cloudscape-design/component-toolkit';

import { Box, DateRangePicker, DateRangePickerProps, FormField, SegmentedControl, SpaceBetween } from '~components';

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

const relativeOptions: ReadonlyArray<DateRangePickerProps.RelativeOption> = [
  { key: 'last-5-minutes', amount: 5, unit: 'minute', type: 'relative' },
  { key: 'last-15-minutes', amount: 15, unit: 'minute', type: 'relative' },
  { key: 'last-30-minutes', amount: 30, unit: 'minute', type: 'relative' },
  { key: 'last-1-hour', amount: 1, unit: 'hour', type: 'relative' },
  { key: 'last-3-hours', amount: 3, unit: 'hour', type: 'relative' },
  { key: 'last-6-hours', amount: 6, unit: 'hour', type: 'relative' },
  { key: 'last-12-hours', amount: 12, unit: 'hour', type: 'relative' },
  { key: 'last-1-day', amount: 1, unit: 'day', type: 'relative' },
  { key: 'last-3-days', amount: 3, unit: 'day', type: 'relative' },
  { key: 'last-1-week', amount: 1, unit: 'week', type: 'relative' },
  { key: 'last-2-weeks', amount: 2, unit: 'week', type: 'relative' },
  { key: 'last-1-month', amount: 1, unit: 'month', type: 'relative' },
];

const widthOptions = [320, 480, 640, 800].map(width => ({ id: String(width), text: `${width}px` }));

export default function InlineRelativeOptionsPage() {
  const { urlParams, setUrlParams } = useAppContext<'containerWidth'>();
  const containerWidth = Number(urlParams.containerWidth) || 800;
  const { props, settings, setSettings } = useDateRangePickerSettings({
    hasValue: false,
    relativeOptionsLayout: 'grid',
    // The wrapper clips its content, which the resize handle requires, so by default the dropdown renders outside of it.
    expandToViewport: true,
  });
  const [measuredWidth, measureRef] = useContainerQuery<number>(entry => entry.contentBoxWidth);

  return (
    <SimplePage
      title="Date range picker: inline relative options"
      subtitle="Drag the bottom-right corner of the dashed box, or pick a width, to resize the container the component reacts to."
      settings={
        <SpaceBetween size="l">
          <FormField label="Container width">
            <SegmentedControl
              selectedId={String(containerWidth)}
              options={widthOptions}
              onChange={({ detail }) => setUrlParams({ containerWidth: detail.selectedId })}
            />
          </FormField>
          <Settings settings={settings} setSettings={setSettings} relativeModeOnly={true} />
        </SpaceBetween>
      }
      screenshotArea={{}}
    >
      <SpaceBetween size="s">
        <div
          style={{
            position: 'relative',
            inlineSize: containerWidth,
            maxInlineSize: '100%',
            overflow: 'hidden',
            resize: 'horizontal',
            border: '2px dashed #7d8998',
            padding: 8,
          }}
        >
          <div ref={measureRef}>
            <FormField label="Time range">
              <DateRangePicker
                {...props}
                relativeOptions={relativeOptions}
                inlineRelativeOptions={inlineRelativeOptions}
                placeholder={undefined}
              />
            </FormField>
          </div>
        </div>
        <Box variant="small">Width available to the component: {measuredWidth ?? '…'}px</Box>
      </SpaceBetween>
    </SimplePage>
  );
}
