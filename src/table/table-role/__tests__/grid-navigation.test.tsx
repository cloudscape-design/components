// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import React, { useRef } from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';

import { KeyCode } from '../../../../lib/components/internal/keycode';
import { GridNavigationProvider } from '../../../../lib/components/table/table-role';
import { actionsColumn, Button, Cell, idColumn, Item, items, nameColumn, TestTable, valueColumn } from './stubs';

function readActiveElement() {
  return document.activeElement ? formatElement(document.activeElement) : null;
}

function readFocusableElements() {
  return Array.from(document.querySelectorAll('[tabIndex="0"]')).map(formatElement);
}

function formatElement(element: Element) {
  const tagName = element.tagName.toUpperCase();
  const text = element.textContent || element.getAttribute('aria-label');
  return `${tagName}[${text}]`;
}

test('updates interactive elements tab indices', async () => {
  render(<TestTable columns={[nameColumn, valueColumn]} items={items} />);
  await waitFor(() => expect(readFocusableElements()).toEqual(['BUTTON[Sort by name]']));
});

test.each([0, 5])('supports arrow keys navigation for startIndex=%s', startIndex => {
  const { container, rerender } = render(
    <TestTable columns={[idColumn, nameColumn]} items={items} startIndex={startIndex} />
  );
  const table = container.querySelector('table')!;

  container.querySelector('th')!.focus();
  expect(readActiveElement()).toBe('TH[ID]');

  fireEvent.keyDown(table, { keyCode: KeyCode.right });
  expect(readActiveElement()).toBe('BUTTON[Sort by name]');

  fireEvent.keyDown(table, { keyCode: KeyCode.down });
  expect(readActiveElement()).toBe('TD[First]');

  fireEvent.keyDown(table, { keyCode: KeyCode.left });
  expect(readActiveElement()).toBe('TD[id1]');

  fireEvent.keyDown(table, { keyCode: KeyCode.up });
  expect(readActiveElement()).toBe('TH[ID]');

  rerender(<TestTable columns={[idColumn, actionsColumn]} items={items} startIndex={startIndex} />);

  fireEvent.keyDown(table, { keyCode: KeyCode.right });
  expect(readActiveElement()).toBe('TH[Actions]');

  fireEvent.keyDown(table, { keyCode: KeyCode.down });
  expect(readActiveElement()).toBe('BUTTON[Delete item id1]');

  fireEvent.keyDown(table, { keyCode: KeyCode.right });
  expect(readActiveElement()).toBe('BUTTON[Copy item id1]');

  fireEvent.keyDown(table, { keyCode: KeyCode.down });
  expect(readActiveElement()).toBe('BUTTON[Copy item id2]');
});

test('supports key combination navigation', () => {
  const { container } = render(<TestTable columns={[nameColumn, valueColumn, actionsColumn]} items={items} />);
  const table = container.querySelector('table')!;

  container.querySelector('button')!.focus();
  expect(readActiveElement()).toBe('BUTTON[Sort by name]');

  fireEvent.keyDown(table, { keyCode: KeyCode.pageDown });
  expect(readActiveElement()).toBe('TD[Second]');

  fireEvent.keyDown(table, { keyCode: KeyCode.pageUp });
  expect(readActiveElement()).toBe('BUTTON[Sort by name]');

  fireEvent.keyDown(table, { keyCode: KeyCode.end });
  expect(readActiveElement()).toBe('TH[Actions]');

  fireEvent.keyDown(table, { keyCode: KeyCode.home });
  expect(readActiveElement()).toBe('BUTTON[Sort by name]');

  fireEvent.keyDown(table, { keyCode: KeyCode.end, ctrlKey: true });
  expect(readActiveElement()).toBe('BUTTON[Copy item id4]');

  fireEvent.keyDown(table, { keyCode: KeyCode.home, ctrlKey: true });
  expect(readActiveElement()).toBe('BUTTON[Sort by name]');

  fireEvent.keyDown(table, { keyCode: KeyCode.backspace }); // Unsupported key
  expect(readActiveElement()).toBe('BUTTON[Sort by name]');
});

test('suppresses grid navigation when focusing on dialog element', async () => {
  const { container } = render(<TestTable columns={[nameColumn, valueColumn]} items={items} />);
  const table = container.querySelector('table')!;

  (container.querySelector('button[aria-label="Sort by value"]') as HTMLElement).focus();
  expect(readFocusableElements()).toEqual(['BUTTON[Sort by value]']);
  expect(readActiveElement()).toEqual('BUTTON[Sort by value]');

  fireEvent.keyDown(table, { keyCode: KeyCode.down });
  expect(readFocusableElements()).toEqual(['BUTTON[Edit value 1]']);
  expect(readActiveElement()).toEqual('BUTTON[Edit value 1]');

  (document.activeElement as HTMLElement).click();
  expect(readFocusableElements().length).toBeGreaterThanOrEqual(3);
  expect(readActiveElement()).toEqual('INPUT[Value input]');

  fireEvent.keyDown(table, { keyCode: KeyCode.down });
  expect(readFocusableElements().length).toBeGreaterThanOrEqual(3);
  expect(readActiveElement()).toEqual('INPUT[Value input]');

  (container.querySelector('button[aria-label="Save"]') as HTMLElement).click();
  await waitFor(() => {
    expect(readFocusableElements()).toEqual(['BUTTON[Edit value 1]']);
    expect(readActiveElement()).toEqual('BUTTON[Edit value 1]');
  });
});

test('updates page size', () => {
  const { container, rerender } = render(<TestTable columns={[idColumn, nameColumn]} items={items} pageSize={3} />);
  const table = container.querySelector('table')!;

  container.querySelector('th')!.focus();
  expect(readActiveElement()).toEqual('TH[ID]');

  fireEvent.keyDown(table, { keyCode: KeyCode.pageDown });
  expect(readActiveElement()).toEqual('TD[id3]');

  rerender(<TestTable columns={[idColumn, nameColumn]} items={items} pageSize={1} />);

  fireEvent.keyDown(table, { keyCode: KeyCode.pageUp });
  expect(readActiveElement()).toEqual('TD[id2]');
});

test('does not throw errors if table is null', () => {
  function TestTable() {
    return (
      <GridNavigationProvider keyboardNavigation={true} pageSize={2} getTable={() => null}>
        {null}
      </GridNavigationProvider>
    );
  }
  expect(() => render(<TestTable />)).not.toThrow();
});

test('ignores keydown modifiers other than ctrl', () => {
  const { container } = render(<TestTable columns={[nameColumn, valueColumn]} items={items} />);
  const table = container.querySelector('table')!;

  container.querySelector('button')!.focus();
  expect(readActiveElement()).toEqual('BUTTON[Sort by name]');

  fireEvent.keyDown(table, { keyCode: KeyCode.down, altKey: true });
  expect(readActiveElement()).toEqual('BUTTON[Sort by name]');

  fireEvent.keyDown(table, { keyCode: KeyCode.down, shiftKey: true });
  expect(readActiveElement()).toEqual('BUTTON[Sort by name]');

  fireEvent.keyDown(table, { keyCode: KeyCode.down, metaKey: true });
  expect(readActiveElement()).toEqual('BUTTON[Sort by name]');

  fireEvent.keyDown(table, { keyCode: KeyCode.down, ctrlKey: true });
  expect(readActiveElement()).toEqual('BUTTON[Sort by name]');

  fireEvent.keyDown(table, { keyCode: KeyCode.end, ctrlKey: true });
  expect(readActiveElement()).toEqual('BUTTON[Edit value 4]');
});

test('cell navigation works when the table is mutated between commands', () => {
  const { container } = render(<TestTable columns={[idColumn, nameColumn, valueColumn]} items={items.slice(0, 1)} />);
  const table = container.querySelector('table')!;

  const button = (container.querySelectorAll('button') as NodeListOf<HTMLElement>)[0];
  button.focus();

  Array.from(table.querySelectorAll('[aria-colindex="3"]')).forEach(node => node.remove());

  fireEvent.keyDown(table, { keyCode: KeyCode.right });
  expect(button).toHaveFocus();

  Array.from(table.querySelectorAll('[aria-rowIndex="2"]')).forEach(node => node.remove());

  fireEvent.keyDown(table, { keyCode: KeyCode.down });
  expect(button).toHaveFocus();

  Array.from(table.querySelectorAll('th')).forEach(node => node.remove());

  fireEvent.keyDown(table, { keyCode: KeyCode.down });
  expect(document.body).toHaveFocus();

  Array.from(table.querySelectorAll('[aria-rowIndex="1"]')).forEach(node => node.remove());

  fireEvent.keyDown(table, { keyCode: KeyCode.down });
  expect(document.body).toHaveFocus();
});

test('throws no error when focusing on incorrect target', () => {
  function TestComponent() {
    const tableRef = useRef<HTMLTableElement>(null);
    return (
      <GridNavigationProvider keyboardNavigation={true} pageSize={2} getTable={() => tableRef.current}>
        <table role="grid" ref={tableRef}>
          <tbody>
            <button>action</button>
            <tr aria-rowindex={1}>
              <td aria-colindex={1}>cell-1-1</td>
              <td aria-colindex={2}>cell-1-2</td>
              <td aria-colindex={3}>cell-1-3</td>
            </tr>
            <svg focusable="false">
              <g tabIndex={0}>graphic</g>
            </svg>
          </tbody>
        </table>
      </GridNavigationProvider>
    );
  }

  const { container } = render(<TestComponent />);
  const button = container.querySelector('button')!;
  const g = container.querySelector('g')!;

  button.focus();
  expect(button).toHaveFocus();

  g.focus();
  expect(g).toHaveFocus();
});

test('restores focus when the node gets removed', async () => {
  // The button must be removed by React so that it unregisters from the navigation context.
  const withoutEditButton = (removedId: null | string) => ({
    ...valueColumn,
    cell: (item: Item) => (item.id === removedId ? <span>{item.value}</span> : valueColumn.cell(item)),
  });
  const { container, rerender } = render(<TestTable columns={[idColumn, withoutEditButton(null)]} items={items} />);

  const editButton = container.querySelector('button[aria-label="Edit value 1"]') as HTMLElement;
  const editButtonCell = editButton.closest('td');

  editButton.focus();
  expect(editButton).toHaveFocus();

  rerender(<TestTable columns={[idColumn, withoutEditButton('id1')]} items={items} />);
  expect(editButton).not.toBeInTheDocument();
  await waitFor(() => expect(editButtonCell).toHaveFocus());
});

test('all elements focus is restored if table changes role after being rendered as grid', async () => {
  const { rerender } = render(<TestTable columns={[valueColumn, idColumn]} items={items} />);

  await waitFor(() => expect(readFocusableElements()).toEqual(['BUTTON[Sort by value]']));

  rerender(<TestTable keyboardNavigation={false} columns={[valueColumn, idColumn]} items={items} />);

  expect(readFocusableElements()).toEqual([
    'BUTTON[Sort by value]',
    'BUTTON[Edit value 1]',
    'BUTTON[Edit value 2]',
    'BUTTON[Edit value 3]',
    'BUTTON[Edit value 4]',
  ]);
});

test('ignores disabled elements', () => {
  function TestComponent() {
    const tableRef = useRef<HTMLTableElement>(null);
    return (
      <GridNavigationProvider keyboardNavigation={true} pageSize={10} getTable={() => tableRef.current}>
        <table role="grid" ref={tableRef}>
          <tbody>
            <tr aria-rowindex={1}>
              <Cell tag="td" aria-colindex={1}>
                Cell
              </Cell>
              <Cell tag="td" aria-colindex={2}>
                <Button>Active</Button>
              </Cell>
              <Cell tag="td" aria-colindex={3}>
                <Button disabled={true}>Inactive</Button>
              </Cell>
            </tr>
          </tbody>
        </table>
      </GridNavigationProvider>
    );
  }

  const { container } = render(<TestComponent />);
  const table = container.querySelector('table')!;
  const cell = container.querySelector('td')!;

  cell.focus();
  expect(readActiveElement()).toEqual('TD[Cell]');

  fireEvent.keyDown(table, { keyCode: KeyCode.right });
  expect(readActiveElement()).toEqual('BUTTON[Active]');

  fireEvent.keyDown(table, { keyCode: KeyCode.right });
  expect(readActiveElement()).toEqual('TD[Inactive]');
});

test('respects element order when navigating between extremes', () => {
  function TestComponent() {
    const tableRef = useRef<HTMLTableElement>(null);
    return (
      <GridNavigationProvider keyboardNavigation={true} pageSize={10} getTable={() => tableRef.current}>
        <table role="grid" ref={tableRef}>
          <tbody>
            <tr aria-rowindex={1}>
              <Cell tag="td" aria-colindex={1}>
                <Button>1</Button>
                <Button>2</Button>
              </Cell>
              <Cell tag="td" aria-colindex={2}>
                <Button>3</Button>
              </Cell>
              <Cell tag="td" aria-colindex={3}>
                <Button>4</Button>
                <Button>5</Button>
              </Cell>
            </tr>
          </tbody>
        </table>
      </GridNavigationProvider>
    );
  }

  const { container } = render(<TestComponent />);
  const table = container.querySelector('table')!;
  const cell = container.querySelector('td')!;

  cell.focus();
  expect(readActiveElement()).toEqual('BUTTON[1]');

  fireEvent.keyDown(table, { keyCode: KeyCode.end });
  expect(readActiveElement()).toBe('BUTTON[5]');

  fireEvent.keyDown(table, { keyCode: KeyCode.home });
  expect(readActiveElement()).toBe('BUTTON[1]');
});

test.each(['td', 'th'] as const)('focuses on the element registered inside focused table %s', tag => {
  function TestTable({ contentType }: { contentType: 'text' | 'button' }) {
    const tableRef = useRef<HTMLTableElement>(null);
    return (
      <GridNavigationProvider keyboardNavigation={true} pageSize={10} getTable={() => tableRef.current}>
        <table role="grid" ref={tableRef}>
          <tbody>
            <tr aria-rowindex={1}>
              <Cell tag={tag} aria-colindex={1}>
                {contentType === 'text' ? 'text' : <Button>action</Button>}
              </Cell>
            </tr>
          </tbody>
        </table>
      </GridNavigationProvider>
    );
  }
  const { container, rerender } = render(<TestTable contentType="text" />);
  const cell = container.querySelector('td,th') as HTMLElement;

  cell.focus();
  expect(readActiveElement()).toEqual(`${tag.toUpperCase()}[text]`);

  rerender(<TestTable contentType="button" />);
  expect(readActiveElement()).toEqual('BUTTON[action]');
});

test('does not focus re-registered element if the focus is not within the table anymore', () => {
  const { container, rerender } = render(
    <div>
      <TestTable columns={[idColumn, valueColumn]} items={items} />
      <button data-testid="outside-focus-target">outside</button>
    </div>
  );
  const firstCell = container.querySelector('td')!;
  const outsideButton = container.querySelector('[data-testid="outside-focus-target"]') as HTMLButtonElement;

  firstCell.focus();
  expect(firstCell).toHaveFocus();

  rerender(
    <div>
      <TestTable columns={[idColumn, valueColumn]} items={items} />
      <button data-testid="outside-focus-target">outside</button>
    </div>
  );
  expect(firstCell).toHaveFocus();

  outsideButton.focus();
  expect(outsideButton).toHaveFocus();

  rerender(
    <div>
      <TestTable columns={[idColumn, valueColumn]} items={items} />
      <button data-testid="outside-focus-target">outside</button>
    </div>
  );
  expect(outsideButton).toHaveFocus();
});
