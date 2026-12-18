// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useState } from 'react';

import { Button, DatePicker, Input, Select, SelectProps, Slider, SpaceBetween, Table, Toggle } from '~components';
import InteractiveGridContent from '~components/internal/components/interactive-grid-content';

interface Row {
  id: string;
  name: string;
}

const rows: Row[] = [
  { id: 'a', name: 'Instance A' },
  { id: 'b', name: 'Instance B' },
  { id: 'c', name: 'Instance C' },
];

const hint = 'Press Enter to edit, Escape to leave';

const sizes = [
  { label: 'Small', value: 's' },
  { label: 'Medium', value: 'm' },
  { label: 'Large', value: 'l' },
];

export default function TableInteractiveGridContentPage() {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [selectedSizes, setSizes] = useState<Record<string, SelectProps.Option>>({});
  const [dates, setDates] = useState<Record<string, string>>({});
  const [enabled, setEnabled] = useState<Record<string, boolean>>({});
  const [capacity, setCapacity] = useState<Record<string, number>>({});

  return (
    <SpaceBetween size="m">
      <h1>Table with interactive grid content</h1>
      <Button>Focus here</Button>
      <Table<Row>
        enableKeyboardNavigation={true}
        ariaLabels={{ tableLabel: 'Instances' }}
        items={rows}
        trackBy="id"
        columnDefinitions={[
          { id: 'name', header: 'Name', cell: item => item.name },
          {
            id: 'actions',
            header: 'Actions',
            cell: item => (
              <SpaceBetween size="xs" direction="horizontal">
                <Button variant="inline-link">{`Open ${item.name}`}</Button>
                <Button variant="inline-icon" iconName="copy" ariaLabel={`Copy ${item.name}`} />
              </SpaceBetween>
            ),
          },
          {
            id: 'enabled',
            header: 'Enabled',
            cell: item => (
              <Toggle
                ariaLabel={`${item.name} enabled`}
                checked={enabled[item.id] ?? true}
                onChange={event => setEnabled(prev => ({ ...prev, [item.id]: event.detail.checked }))}
              />
            ),
          },
          {
            id: 'configuration',
            header: 'Configuration',
            cell: item => (
              <InteractiveGridContent ariaLabel={`Configuration of ${item.name}`} hint={hint}>
                <SpaceBetween size="xs" direction="horizontal">
                  <Input
                    ariaLabel={`Note for ${item.name}`}
                    placeholder="Note"
                    value={notes[item.id] ?? ''}
                    onChange={event => setNotes(prev => ({ ...prev, [item.id]: event.detail.value }))}
                  />
                  <Select
                    ariaLabel={`Size of ${item.name}`}
                    selectedOption={selectedSizes[item.id] ?? sizes[0]}
                    options={sizes}
                    onChange={event => setSizes(prev => ({ ...prev, [item.id]: event.detail.selectedOption }))}
                  />
                  <Button>Save</Button>
                </SpaceBetween>
              </InteractiveGridContent>
            ),
          },
          {
            id: 'expiry',
            header: 'Expiry',
            cell: item => (
              <InteractiveGridContent ariaLabel={`Expiry of ${item.name}`} hint={hint}>
                <DatePicker
                  ariaLabel={`Expiry of ${item.name}`}
                  placeholder="YYYY/MM/DD"
                  value={dates[item.id] ?? ''}
                  onChange={event => setDates(prev => ({ ...prev, [item.id]: event.detail.value }))}
                />
              </InteractiveGridContent>
            ),
          },
          {
            id: 'capacity',
            header: 'Capacity',
            cell: item => (
              <InteractiveGridContent ariaLabel={`Capacity of ${item.name}`} hint={hint}>
                <div style={{ inlineSize: 160 }}>
                  <Slider
                    ariaLabel={`Capacity of ${item.name}`}
                    value={capacity[item.id] ?? 2}
                    min={1}
                    max={8}
                    step={1}
                    onChange={event => setCapacity(prev => ({ ...prev, [item.id]: event.detail.value }))}
                  />
                </div>
              </InteractiveGridContent>
            ),
          },
        ]}
      />
      <Button>Focus after</Button>
    </SpaceBetween>
  );
}
