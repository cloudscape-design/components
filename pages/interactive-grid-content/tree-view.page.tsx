// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useState } from 'react';

import { Box, Button, ControlGroup, Input, Select, SpaceBetween, TreeView } from '~components';
import InteractiveGridContent from '~components/internal/components/interactive-grid-content';

import { GridButton, GridInput, GridLink } from './grid-elements';

interface Item {
  id: string;
  content: React.ReactNode;
  announcementLabel: string;
  children?: Item[];
}

const operators = [
  { label: '=', description: 'Equals', value: '=' },
  { label: '!=', description: 'Does not equal', value: '!=' },
  { label: ':', description: 'Contains', value: ':' },
];

export default function TreeViewInteractiveGridContentPage() {
  const [label, setLabel] = useState('');
  const [operator, setOperator] = useState<(typeof operators)[number]>(operators[0]);
  const [value, setValue] = useState('');
  const [removed, setRemoved] = useState(0);

  const items: Item[] = [
    {
      id: 'cloudscape',
      announcementLabel: 'Cloudscape button',
      content: (
        <>
          Cloudscape button: <Button variant="inline-link">Details</Button>
        </>
      ),
    },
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
      id: 'group',
      announcementLabel: 'Label filter',
      content: (
        <InteractiveGridContent ariaLabel="Label filter" hint="Press Enter to interact, Escape to leave">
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
      children: [{ id: 'child', announcementLabel: 'Child item', content: 'Child item' }],
    },
    {
      id: 'group-native',
      announcementLabel: 'Native controls',
      content: (
        <InteractiveGridContent ariaLabel="Native controls" hint="Press Enter to interact, Escape to leave">
          <GridInput aria-label="Native input" data-testid="grid-input" /> <GridButton>Apply</GridButton>
        </InteractiveGridContent>
      ),
    },
    { id: 'last', announcementLabel: 'Last item', content: 'Last item' },
  ];

  return (
    <SpaceBetween size="m">
      <h1>Tree view with interactive grid content</h1>
      <Button>Focus here</Button>
      <TreeView<Item>
        ariaLabel="Interactive grid content"
        items={items}
        renderItem={item => item}
        getItemId={item => item.id}
        getItemChildren={item => item.children}
        expandedItems={['group']}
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
