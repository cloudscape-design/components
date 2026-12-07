// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

import { useCollection } from '@cloudscape-design/collection-hooks';

import Button from '~components/button';
import ButtonDropdown, { ButtonDropdownProps } from '~components/button-dropdown';
import Header from '~components/header';
import Icon from '~components/icon';
import SpaceBetween from '~components/space-between';
import TableBody from '~components/table-body';
import TableBodyCell from '~components/table-body-cell';
import TableHead from '~components/table-head';
import TableHeaderCell from '~components/table-header-cell';
import TableRoot from '~components/table-root';
import TableRow from '~components/table-row';

import { SimplePage } from '../app/templates';
import { compareItems, Item, makeItems, SortKey } from './common';

import styles from './styles.scss';

type SortDirection = 'ascending' | 'descending';

const COLUMNS: ReadonlyArray<{ key: SortKey; label: string; disabled?: boolean }> = [
  { key: 'name', label: 'Name' },
  { key: 'type', label: 'Type' },
  { key: 'size', label: 'Size' },
  { key: 'status', label: 'Status' },
];

const items = makeItems(12);

export default function TableSortingPage() {
  const {
    items: rows,
    collectionProps,
    actions,
  } = useCollection(items, {
    sorting: { defaultState: { sortingColumn: sortingColumn('name') } },
  });
  const sortedKey = collectionProps.sortingColumn?.sortingField;

  return (
    <SimplePage title="Table atomics — sorting (auto layout)" screenshotArea={{}}>
      <SpaceBetween size="s">
        <Header counter={`(${rows.length})`}>Resources</Header>
        <TableRoot ariaLabel="Resources">
          <TableHead>
            <TableRow>
              {COLUMNS.map(({ key, label, disabled }, columnIndex) => {
                const direction = key === sortedKey ? toDirection(!!collectionProps.sortingDescending) : undefined;
                return (
                  <TableHeaderCell key={key} disablePaddings={true} ariaSort={direction}>
                    <Button
                      variant={headerVariant(columnIndex)}
                      formAction="none"
                      wrapText={false}
                      disabled={disabled}
                      iconAlign="right"
                      customIcon={sortIcon(direction, disabled)}
                      onClick={() =>
                        actions.setSorting({
                          sortingColumn: sortingColumn(key),
                          isDescending: direction === 'ascending',
                        })
                      }
                    >
                      {label}
                    </Button>
                  </TableHeaderCell>
                );
              })}
            </TableRow>
          </TableHead>
          <ResourceRows rows={rows} />
        </TableRoot>
        <Header description="Shift+click or Shift+Enter adds a column to the sort.">Multi-column sort</Header>
        <MultiSortTable />
      </SpaceBetween>
    </SimplePage>
  );
}

function MultiSortTable() {
  const {
    items: rows,
    collectionProps,
    actions,
  } = useCollection(items, {
    sorting: {
      multiColumn: true,
      defaultSortingColumns: [
        { sortingColumn: sortingColumn('type') },
        { sortingColumn: sortingColumn('size'), isDescending: true },
      ],
    },
  });
  const sorting = collectionProps.multiColumnSort!.sortingColumns;

  return (
    <TableRoot ariaLabel="Resources, sorted by multiple columns">
      <TableHead>
        <TableRow>
          {COLUMNS.map(({ key, label, disabled }, columnIndex) => {
            const index = sorting.findIndex(entry => entry.sortingColumn.sortingField === key);
            const entry = sorting[index];
            const direction = entry ? toDirection(!!entry.isDescending) : undefined;
            const priority = sorting.length > 1 && entry ? index + 1 : undefined;
            // Only the first sorted column is the sort order, so only it has aria-sort. The others say their direction
            // in their name, through the icon's aria label, and their priority is the visible number.
            const isPrimary = index === 0;
            return (
              <TableHeaderCell key={key} disablePaddings={true} ariaSort={isPrimary ? direction : undefined}>
                <div className={styles['sort-with-menu']}>
                  <Button
                    variant={headerVariant(columnIndex)}
                    formAction="none"
                    wrapText={false}
                    disabled={disabled}
                    iconAlign="right"
                    customIcon={
                      priority ? (
                        <SpaceBetween direction="horizontal" size="xxs" alignItems="center">
                          <span>{priority}</span>
                          {sortIcon(direction, disabled, !isPrimary)}
                        </SpaceBetween>
                      ) : (
                        sortIcon(direction, disabled)
                      )
                    }
                    onClick={({ detail }) => {
                      const next = { sortingColumn: sortingColumn(key), isDescending: direction === 'ascending' };
                      actions.setMultiSorting(
                        !detail.shiftKey
                          ? [next]
                          : entry
                            ? sorting.map(e => (e === entry ? next : e))
                            : [...sorting, next]
                      );
                    }}
                  >
                    {label}
                  </Button>
                  <SortMenu
                    label={label}
                    entry={entry}
                    onAction={action => {
                      const column = sortingColumn(key);
                      const only = (isDescending: boolean) => [{ sortingColumn: column, isDescending }];
                      switch (action) {
                        case 'sort-ascending':
                        case 'sort-descending': {
                          const isDescending = action === 'sort-descending';
                          actions.setMultiSorting(
                            entry
                              ? sorting.map(e => (e === entry ? { sortingColumn: column, isDescending } : e))
                              : only(isDescending)
                          );
                          break;
                        }
                        case 'add-to-sort-ascending':
                        case 'add-to-sort-descending':
                          actions.setMultiSorting([
                            ...sorting,
                            { sortingColumn: column, isDescending: action === 'add-to-sort-descending' },
                          ]);
                          break;
                        case 'remove-from-sort':
                          actions.setMultiSorting(sorting.filter(e => e !== entry));
                          break;
                      }
                    }}
                  />
                </div>
              </TableHeaderCell>
            );
          })}
        </TableRow>
      </TableHead>
      <ResourceRows rows={rows} />
    </TableRoot>
  );
}

// The first column lines up with the table's edge.
function headerVariant(columnIndex: number) {
  return columnIndex === 0 ? 'table-header-cell-first' : 'table-header-cell';
}

type SortMenuAction =
  | 'sort-ascending'
  | 'sort-descending'
  | 'add-to-sort-ascending'
  | 'add-to-sort-descending'
  | 'remove-from-sort';

// As the existing Table's sort menu: sort by this column alone, or add it to or remove it from the sort.
function SortMenu({
  label,
  entry,
  onAction,
}: {
  label: string;
  entry: { isDescending?: boolean } | undefined;
  onAction: (action: SortMenuAction) => void;
}) {
  const items: ButtonDropdownProps.ItemOrGroup[] = [
    { id: 'sort-ascending', text: 'Sort ascending', itemType: 'checkbox', checked: !!entry && !entry.isDescending },
    { id: 'sort-descending', text: 'Sort descending', itemType: 'checkbox', checked: !!entry && !!entry.isDescending },
    {
      id: 'multi-column-sort',
      text: 'Multi-column sort',
      items: [
        { id: 'add-to-sort-ascending', text: 'Add to sort ascending', disabled: !!entry },
        { id: 'add-to-sort-descending', text: 'Add to sort descending', disabled: !!entry },
        { id: 'remove-from-sort', text: 'Remove from sort', disabled: !entry },
      ],
    },
  ];
  return (
    <ButtonDropdown
      variant="icon"
      expandToViewport={true}
      ariaLabel={`Sort options for ${label}`}
      items={items}
      onItemClick={({ detail }) => onAction(detail.id as SortMenuAction)}
    />
  );
}

function sortingColumn(key: SortKey) {
  return { sortingField: key, sortingComparator: (a: Item, b: Item) => compareItems(key, a, b) };
}

// A disabled column that isn't sorted has nothing to indicate, as in the existing Table.
function sortIcon(direction: SortDirection | undefined, disabled = false, announceDirection = false) {
  if (!direction) {
    return disabled ? null : <Icon name="caret-down" />;
  }
  return (
    <Icon
      name={direction === 'ascending' ? 'caret-up-filled' : 'caret-down-filled'}
      ariaLabel={announceDirection ? direction : undefined}
    />
  );
}

function ResourceRows({ rows }: { rows: ReadonlyArray<Item> }) {
  return (
    <TableBody>
      {rows.map(item => (
        <TableRow key={item.id}>
          <TableBodyCell>{item.name}</TableBodyCell>
          <TableBodyCell>{item.type}</TableBodyCell>
          <TableBodyCell>{item.size}</TableBodyCell>
          <TableBodyCell>{item.status}</TableBodyCell>
        </TableRow>
      ))}
    </TableBody>
  );
}

function toDirection(descending: boolean): SortDirection {
  return descending ? 'descending' : 'ascending';
}
