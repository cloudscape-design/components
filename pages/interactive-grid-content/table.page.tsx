// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useState } from 'react';

import { Button, Input, Select, SpaceBetween, Table } from '~components';
import InteractiveGridContent from '~components/internal/components/interactive-grid-content';

import { GridButton, GridInput } from './grid-elements';

const rows = [
  { id: 'a', name: 'Row A' },
  { id: 'b', name: 'Row B' },
  { id: 'c', name: 'Row C' },
];

const sizes = [
  { label: 'Small', value: 's' },
  { label: 'Large', value: 'l' },
];

export default function TableInteractiveGridContentPage() {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [size, setSize] = useState(sizes[0]);

  return (
    <SpaceBetween size="m">
      <h1>Table with interactive grid content</h1>
      <Button>Focus here</Button>
      <Table
        enableKeyboardNavigation={true}
        ariaLabels={{ tableLabel: 'Rows' }}
        items={rows}
        trackBy="id"
        columnDefinitions={[
          { id: 'name', header: 'Name', cell: item => item.name },
          {
            id: 'button',
            header: 'Native button, connected',
            cell: item => <GridButton>{`Open ${item.name}`}</GridButton>,
          },
          {
            id: 'group',
            header: 'Group',
            cell: item => (
              <InteractiveGridContent ariaLabel={`Edit ${item.name}`} hint="Press Enter to edit, Escape to leave">
                <SpaceBetween size="xs" direction="horizontal">
                  <Input
                    ariaLabel={`Note for ${item.name}`}
                    value={notes[item.id] ?? ''}
                    onChange={event => setNotes(prev => ({ ...prev, [item.id]: event.detail.value }))}
                  />
                  <Select
                    ariaLabel={`Size for ${item.name}`}
                    selectedOption={size}
                    options={sizes}
                    onChange={event => setSize(event.detail.selectedOption as (typeof sizes)[number])}
                  />
                  <GridInput aria-label={`Native note for ${item.name}`} />
                  <Button>Save</Button>
                </SpaceBetween>
              </InteractiveGridContent>
            ),
          },
          {
            id: 'input',
            header: 'Input, no group',
            cell: item => <Input ariaLabel={`Plain input for ${item.name}`} value="" onChange={() => {}} />,
          },
        ]}
      />
      <Button>Focus after</Button>
    </SpaceBetween>
  );
}
