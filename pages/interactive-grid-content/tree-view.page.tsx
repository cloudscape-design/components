// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useState } from 'react';

import {
  Autosuggest,
  Box,
  Button,
  ControlGroup,
  DateRangePicker,
  DateRangePickerProps,
  Input,
  Multiselect,
  MultiselectProps,
  SegmentedControl,
  Select,
  Slider,
  SpaceBetween,
  Toggle,
  TokenGroup,
  TreeView,
} from '~components';
import InteractiveGridContent from '~components/internal/components/interactive-grid-content';

interface Item {
  id: string;
  content: React.ReactNode;
  announcementLabel: string;
  actions?: React.ReactNode;
  children?: Item[];
}

const hint = 'Press Enter to interact, Escape to leave';

const operators = [
  { label: '=', description: 'Equals', value: '=' },
  { label: '!=', description: 'Does not equal', value: '!=' },
  { label: ':', description: 'Contains', value: ':' },
];

const tagOptions = [
  { label: 'production', value: 'production' },
  { label: 'staging', value: 'staging' },
  { label: 'team-a', value: 'team-a' },
  { label: 'team-b', value: 'team-b' },
];

const regions = ['us-east-1', 'us-west-2', 'eu-west-1', 'eu-central-1', 'ap-southeast-2'].map(value => ({ value }));

export default function TreeViewInteractiveGridContentPage() {
  const [label, setLabel] = useState('');
  const [operator, setOperator] = useState<(typeof operators)[number]>(operators[0]);
  const [value, setValue] = useState('');
  const [tags, setTags] = useState<MultiselectProps.Options>([tagOptions[0]]);
  const [region, setRegion] = useState('');
  const [removed, setRemoved] = useState(0);
  const [live, setLive] = useState(true);
  const [range, setRange] = useState<DateRangePickerProps.Value | null>(null);
  const [sampleRate, setSampleRate] = useState(50);
  const [view, setView] = useState('table');

  const items: Item[] = [
    {
      id: 'filters',
      announcementLabel: 'Filters',
      content: 'Filters',
      actions: <Button variant="inline-icon" iconName="add-plus" ariaLabel="Add filter" />,
      children: [
        {
          id: 'label-filter',
          announcementLabel: 'Label filter',
          content: (
            <InteractiveGridContent ariaLabel="Label filter" hint={hint}>
              <ControlGroup
                inlineLabelText="Label"
                actionButton={{
                  ariaLabel: 'Remove filter',
                  iconName: 'remove',
                  onClick: () => setRemoved(count => count + 1),
                }}
              >
                <Input
                  value={label}
                  placeholder="Label name"
                  ariaLabel="Label name"
                  onChange={event => setLabel(event.detail.value)}
                />
                <Select
                  selectedOption={operator}
                  ariaLabel="Operator"
                  options={operators}
                  onChange={event => setOperator(event.detail.selectedOption as (typeof operators)[number])}
                />
                <Input
                  value={value}
                  placeholder="Label value"
                  ariaLabel="Label value"
                  onChange={event => setValue(event.detail.value)}
                />
              </ControlGroup>
            </InteractiveGridContent>
          ),
        },
        {
          id: 'tag-filter',
          announcementLabel: 'Tag filter',
          content: (
            <InteractiveGridContent ariaLabel="Tag filter" hint={hint}>
              <Multiselect
                selectedOptions={tags}
                options={tagOptions}
                placeholder="Choose tags"
                ariaLabel="Tags"
                hideTokens={true}
                onChange={event => setTags(event.detail.selectedOptions)}
              />
            </InteractiveGridContent>
          ),
        },
        {
          id: 'region-filter',
          announcementLabel: 'Region filter',
          content: (
            <InteractiveGridContent ariaLabel="Region filter" hint={hint}>
              <SpaceBetween size="xs" direction="horizontal">
                <Autosuggest
                  value={region}
                  options={regions}
                  placeholder="Region"
                  ariaLabel="Region"
                  enteredTextLabel={text => `Use "${text}"`}
                  onChange={event => setRegion(event.detail.value)}
                />
                <Button onClick={() => setRegion('')}>Clear</Button>
              </SpaceBetween>
            </InteractiveGridContent>
          ),
        },
      ],
    },
    {
      id: 'settings',
      announcementLabel: 'Settings',
      content: 'Settings',
      children: [
        {
          id: 'live',
          announcementLabel: 'Live updates',
          content: (
            <Toggle checked={live} onChange={event => setLive(event.detail.checked)}>
              Live updates
            </Toggle>
          ),
        },
        {
          id: 'window',
          announcementLabel: 'Time window',
          content: (
            <DateRangePicker
              value={range}
              onChange={event => setRange(event.detail.value)}
              relativeOptions={[
                { key: 'previous-1-hour', amount: 1, unit: 'hour', type: 'relative' },
                { key: 'previous-1-day', amount: 1, unit: 'day', type: 'relative' },
              ]}
              isValidRange={() => ({ valid: true })}
              placeholder="Time window"
              ariaLabel="Time window"
            />
          ),
        },
        {
          id: 'sample-rate',
          announcementLabel: 'Sample rate',
          content: (
            <InteractiveGridContent ariaLabel="Sample rate" hint={hint}>
              <div style={{ inlineSize: 240 }}>
                <Slider
                  value={sampleRate}
                  min={0}
                  max={100}
                  step={10}
                  ariaLabel="Sample rate"
                  onChange={event => setSampleRate(event.detail.value)}
                />
              </div>
            </InteractiveGridContent>
          ),
        },
        {
          id: 'view',
          announcementLabel: 'View',
          content: (
            <InteractiveGridContent ariaLabel="View" hint={hint}>
              <SegmentedControl
                selectedId={view}
                label="View"
                options={[
                  { id: 'table', text: 'Table' },
                  { id: 'cards', text: 'Cards' },
                  { id: 'chart', text: 'Chart' },
                ]}
                onChange={event => setView(event.detail.selectedId)}
              />
            </InteractiveGridContent>
          ),
        },
        {
          id: 'owners',
          announcementLabel: 'Owners',
          content: (
            <TokenGroup
              items={['alice', 'bob', 'carol', 'dave'].map(label => ({ label }))}
              limit={2}
              readOnly={true}
              i18nStrings={{ limitShowMore: 'Show more', limitShowFewer: 'Show fewer' }}
            />
          ),
        },
      ],
    },
    {
      id: 'results',
      announcementLabel: 'Results',
      content: (
        <>
          Results <Button variant="inline-link">View all</Button>
        </>
      ),
    },
  ];

  return (
    <SpaceBetween size="m">
      <h1>Tree view with interactive grid content</h1>
      <Button>Focus here</Button>
      <TreeView<Item>
        ariaLabel="Filters"
        items={items}
        renderItem={item => item}
        getItemId={item => item.id}
        getItemChildren={item => item.children}
        expandedItems={['filters', 'settings']}
        i18nStrings={{
          expandButtonLabel: () => 'Expand item',
          collapseButtonLabel: () => 'Collapse item',
        }}
      />
      <Button>Focus after</Button>
      <Box data-testid="removed">Remove clicks: {removed}</Box>
    </SpaceBetween>
  );
}
