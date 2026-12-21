// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';

import createWrapper from '../../../lib/components/test-utils/dom';
import TreeView, { TreeViewProps } from '../../../lib/components/tree-view';
import { KeyCode } from '../../internal/keycode';

interface Item {
  id: string;
  children?: Item[];
}

const items: Item[] = [{ id: 'parent', children: [{ id: 'child' }] }, { id: 'leaf' }];

function renderTreeView(props: Partial<TreeViewProps<Item>> = {}) {
  const { container } = render(
    <>
      <button>before</button>
      <TreeView<Item>
        ariaLabel="Tree"
        navigationModel="tree"
        items={items}
        getItemId={item => item.id}
        getItemChildren={item => item.children}
        renderItem={item => ({
          announcementLabel: item.id,
          content: (
            <div>
              <input aria-label={`${item.id} input`} />
              <button>{`${item.id} action`}</button>
            </div>
          ),
        })}
        {...props}
      />
      <button>after</button>
    </>
  );
  const wrapper = createWrapper(container).findTreeView()!;
  const item = (id: string) => wrapper.findItemById(id)!.getElement();
  return { wrapper, item };
}

const keyCodes: Record<string, number> = {
  Enter: KeyCode.enter,
  Escape: KeyCode.escape,
  Tab: KeyCode.tab,
  ArrowUp: KeyCode.up,
  ArrowDown: KeyCode.down,
  ArrowLeft: KeyCode.left,
  ArrowRight: KeyCode.right,
};

const keydown = (key: string, options: { shiftKey?: boolean } = {}) =>
  fireEvent.keyDown(document.activeElement!, { key, keyCode: keyCodes[key], ...options });

const label = () => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent;

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('tree items are a single tab stop with a roving tab index', () => {
  const { item } = renderTreeView();
  act(() => jest.runOnlyPendingTimers());
  expect(item('parent').tabIndex).toBe(0);
  expect(item('leaf').tabIndex).toBe(-1);

  act(() => item('parent').focus());
  keydown('ArrowDown');
  expect(document.activeElement).toBe(item('leaf'));
  expect(item('leaf').tabIndex).toBe(0);
  expect(item('parent').tabIndex).toBe(-1);
});

test('Left and Right arrows only collapse and expand items with sub-items', () => {
  const onItemToggle = jest.fn();
  const { item } = renderTreeView({ onItemToggle });

  act(() => item('leaf').focus());
  keydown('ArrowRight');
  keydown('ArrowLeft');
  expect(onItemToggle).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(item('leaf'));

  act(() => item('parent').focus());
  keydown('ArrowLeft');
  expect(onItemToggle).not.toHaveBeenCalled();
  keydown('ArrowRight');
  expect(onItemToggle).toHaveBeenCalledWith(
    expect.objectContaining({ detail: expect.objectContaining({ id: 'parent', expanded: true }) })
  );
  expect(document.activeElement).toBe(item('parent'));
});

test('Enter focuses the toggle when it is the first element, otherwise the first element of the content', () => {
  const { item } = renderTreeView();

  act(() => item('parent').focus());
  keydown('Enter');
  expect(document.activeElement?.tagName).toBe('BUTTON');
  expect(label()).toContain('parent');
  expect(item('parent').contains(document.activeElement)).toBe(true);

  act(() => item('leaf').focus());
  keydown('Enter');
  expect(label()).toBe('leaf input');
});

test('Tab and Shift+Tab loop inside the item, and Escape returns focus to the item', () => {
  const { item } = renderTreeView();

  act(() => item('leaf').focus());
  keydown('Enter');
  expect(label()).toBe('leaf input');
  keydown('Tab');
  expect(label()).toBe('leaf action');
  keydown('Tab');
  expect(label()).toBe('leaf input');
  keydown('Tab', { shiftKey: true });
  expect(label()).toBe('leaf action');

  keydown('Escape');
  expect(document.activeElement).toBe(item('leaf'));
});

test('Escape is left to the control when it has an expanded popup', () => {
  const { item } = renderTreeView();

  act(() => item('leaf').focus());
  keydown('Enter');
  document.activeElement!.setAttribute('aria-expanded', 'true');
  keydown('Escape');
  expect(label()).toBe('leaf input');
});

test('the tree item gets the label and no separate focus target is rendered', () => {
  const { item } = renderTreeView();
  expect(item('leaf').getAttribute('aria-label')).toBe('leaf');
  expect(item('leaf').querySelector('[role="group"][tabindex]')).toBeNull();
});
