// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

import { Button, Input, SpaceBetween, Table, TreeView } from '~components';
import InteractiveGridContent from '~components/internal/components/interactive-grid-content';

import { GridButton, GridInput, GridLink } from './grid-elements';

interface Item {
  id: string;
  content: React.ReactNode;
  announcementLabel: string;
}

const hint = 'Press Enter to interact, Escape to leave';

const treeItems: Item[] = [
  {
    id: 'native-connected',
    announcementLabel: 'Native elements, connected',
    content: (
      <>
        Native elements, connected: <GridButton data-testid="grid-button">Details</GridButton>{' '}
        <GridLink href="#docs" data-testid="grid-link">
          Documentation
        </GridLink>
      </>
    ),
  },
  {
    id: 'native-unconnected',
    announcementLabel: 'Native elements, not connected',
    content: (
      <>
        Native elements, not connected: <button data-testid="plain-button">Details</button>{' '}
        <input aria-label="Plain input" data-testid="plain-input" />
      </>
    ),
  },
  {
    id: 'group-native-connected',
    announcementLabel: 'Group of connected native controls',
    content: (
      <InteractiveGridContent ariaLabel="Group of connected native controls" hint={hint}>
        <GridInput aria-label="Connected native input" /> <GridButton>Apply</GridButton>
      </InteractiveGridContent>
    ),
  },
  {
    id: 'group-native-unconnected',
    announcementLabel: 'Group with an unconnected input',
    content: (
      <InteractiveGridContent ariaLabel="Group with an unconnected input" hint={hint}>
        <input aria-label="Unconnected native input" data-testid="unconnected-in-group" />{' '}
        <GridButton>Apply</GridButton>
      </InteractiveGridContent>
    ),
  },
  {
    id: 'group-without-hint',
    announcementLabel: 'Group without hint',
    content: (
      <InteractiveGridContent ariaLabel="Group without hint">
        <Input value="" ariaLabel="Input in a group without hint" onChange={() => {}} />
      </InteractiveGridContent>
    ),
  },
];

const rows = [
  { id: 'a', name: 'Row A' },
  { id: 'b', name: 'Row B' },
];

export default function InteractiveGridContentVariantsPage() {
  return (
    <SpaceBetween size="m">
      <h1>Interactive grid content variants</h1>
      <Button>Focus here</Button>
      <TreeView<Item>
        ariaLabel="Variants"
        items={treeItems}
        renderItem={item => item}
        getItemId={item => item.id}
        getItemChildren={() => undefined}
      />
      <Button>Between</Button>
      <Table
        enableKeyboardNavigation={true}
        ariaLabels={{ tableLabel: 'Variants table' }}
        items={rows}
        trackBy="id"
        columnDefinitions={[
          { id: 'name', header: 'Name', cell: item => item.name },
          {
            id: 'native-button',
            header: 'Connected native button',
            cell: item => <GridButton>{`Open ${item.name}`}</GridButton>,
          },
          {
            id: 'plain-input',
            header: 'Input outside a group',
            cell: item => <Input ariaLabel={`Plain input for ${item.name}`} value="" onChange={() => {}} />,
          },
          {
            id: 'native-group',
            header: 'Group of connected native controls',
            cell: item => (
              <InteractiveGridContent ariaLabel={`Native controls for ${item.name}`} hint={hint}>
                <GridInput aria-label={`Native note for ${item.name}`} /> <GridButton>Save</GridButton>
              </InteractiveGridContent>
            ),
          },
        ]}
      />
      <Button>Focus after</Button>
    </SpaceBetween>
  );
}
