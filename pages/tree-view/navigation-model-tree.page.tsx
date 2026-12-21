// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useState } from 'react';

import Box from '~components/box';
import Button from '~components/button';
import Container from '~components/container';
import ControlGroup from '~components/control-group';
import Header from '~components/header';
import Input from '~components/input';
import Select, { SelectProps } from '~components/select';
import SpaceBetween from '~components/space-between';
import TreeView from '~components/tree-view';

import ScreenshotArea from '../utils/screenshot-area';

interface Condition {
  id: string;
  kind: 'condition';
  attribute: SelectProps.Option | null;
  operator: SelectProps.Option | null;
  value: string;
}

interface Group {
  id: string;
  kind: 'group';
  label: string;
  children: ReadonlyArray<Row>;
}

type Row = Condition | Group;

const attributes: SelectProps.Options = [
  { value: 'region', label: 'Region' },
  { value: 'instance-type', label: 'Instance type' },
  { value: 'status', label: 'Status' },
];

const operators: SelectProps.Options = [
  { value: '=', label: '=' },
  { value: '!=', label: '!=' },
  { value: 'like', label: 'LIKE' },
];

const condition = (id: string, attribute: number, operator: number, value: string): Condition => ({
  id,
  kind: 'condition',
  attribute: attributes[attribute],
  operator: operators[operator],
  value,
});

const initialRows: ReadonlyArray<Row> = [
  condition('condition-1', 0, 0, 'us-east-1'),
  {
    id: 'group-1',
    kind: 'group',
    label: 'Or',
    children: [condition('condition-2', 1, 0, 't3.micro'), condition('condition-3', 2, 1, 'stopped')],
  },
  condition('condition-4', 2, 2, 'running'),
];

function updateRows(rows: ReadonlyArray<Row>, update: (row: Row) => Row | null): ReadonlyArray<Row> {
  return rows.flatMap<Row>(row => {
    const updated = update(row);
    if (!updated) {
      return [];
    }
    return updated.kind === 'group' ? [{ ...updated, children: updateRows(updated.children, update) }] : [updated];
  });
}

export default function TreeViewNavigationModelTreePage() {
  const [rows, setRows] = useState(initialRows);
  const [expandedItems, setExpandedItems] = useState<ReadonlyArray<string>>(['group-1']);

  const updateCondition = (id: string, patch: Partial<Condition>) =>
    setRows(prev => updateRows(prev, row => (row.id === id && row.kind === 'condition' ? { ...row, ...patch } : row)));
  const removeRow = (id: string) => setRows(prev => updateRows(prev, row => (row.id === id ? null : row)));

  return (
    <Box padding="l">
      <SpaceBetween size="m">
        <h1>Tree view with the tree navigation model</h1>
        <Box variant="p">
          Left and Right arrows collapse and expand groups. Enter moves focus inside a row, Tab loops through its
          controls, and Escape returns focus to the row.
        </Box>

        <Button>Focus before</Button>

        <ScreenshotArea>
          <Container header={<Header variant="h2">Where</Header>}>
            <TreeView<Row>
              ariaLabel="Conditions"
              navigationModel="tree"
              connectorLines="vertical"
              items={rows}
              getItemId={row => row.id}
              getItemChildren={row => (row.kind === 'group' ? row.children : undefined)}
              expandedItems={expandedItems}
              onItemToggle={({ detail }) =>
                setExpandedItems(prev => (detail.expanded ? [...prev, detail.id] : prev.filter(id => id !== detail.id)))
              }
              i18nStrings={{
                expandButtonLabel: () => 'Expand',
                collapseButtonLabel: () => 'Collapse',
              }}
              renderItem={row =>
                row.kind === 'group'
                  ? {
                      announcementLabel: `${row.label} group`,
                      content: (
                        <ControlGroup
                          actionButton={{
                            iconName: 'remove',
                            ariaLabel: `Remove ${row.label} group`,
                            onClick: () => removeRow(row.id),
                          }}
                        >
                          <Box variant="strong">{row.label} group</Box>
                        </ControlGroup>
                      ),
                    }
                  : {
                      announcementLabel: `Condition ${row.attribute?.label ?? ''} ${row.operator?.label ?? ''} ${row.value}`,
                      content: (
                        <ControlGroup
                          actionButton={{
                            iconName: 'remove',
                            ariaLabel: 'Remove condition',
                            onClick: () => removeRow(row.id),
                          }}
                        >
                          <Select
                            ariaLabel="Attribute"
                            selectedOption={row.attribute}
                            options={attributes}
                            onChange={({ detail }) => updateCondition(row.id, { attribute: detail.selectedOption })}
                          />
                          <Select
                            ariaLabel="Operator"
                            selectedOption={row.operator}
                            options={operators}
                            onChange={({ detail }) => updateCondition(row.id, { operator: detail.selectedOption })}
                          />
                          <Input
                            ariaLabel="Value"
                            value={row.value}
                            onChange={({ detail }) => updateCondition(row.id, { value: detail.value })}
                          />
                        </ControlGroup>
                      ),
                    }
              }
            />
          </Container>
        </ScreenshotArea>

        <Button>Focus after</Button>
      </SpaceBetween>
    </Box>
  );
}
