// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import createWrapper from '../../../lib/components/test-utils/dom';
import TreeView, { TreeViewProps } from '../../../lib/components/tree-view';
import {
  TreeKeyboardNavigationProcessor,
  TreeKeyboardNavigationProvider,
} from '../../../lib/components/tree-view/keyboard-navigation';
import { KeyCode } from '../../internal/keycode';

interface Item {
  id: string;
  content: React.ReactNode;
  children?: Item[];
}

const items: Item[] = [
  {
    id: 'parent',
    content: <input aria-label="Parent input" />,
    children: [{ id: 'child', content: <input aria-label="Child input" /> }],
  },
  {
    id: 'leaf',
    content: (
      <div>
        <input aria-label="Leaf input" />
        <button>Leaf action</button>
      </div>
    ),
  },
  { id: 'text', content: <span data-testid="text-span">Text only</span> },
  {
    id: 'mixed',
    content: (
      <div>
        <span data-testid="mixed-span">Label</span>
        <button tabIndex={-1}>Not tabbable</button>
        <button disabled={true} tabIndex={0}>
          Disabled
        </button>
        <div aria-hidden="true">
          <button>Hidden</button>
        </div>
        <button>
          <span data-testid="nested-span">First</span>
        </button>
        <button>Second</button>
        <svg data-testid="svg" />
      </div>
    ),
  },
  ...Array.from({ length: 12 }, (_, index) => ({ id: `item-${index}`, content: `Item ${index}` })),
];

const TestTreeView = (props: Partial<TreeViewProps<Item>> = {}) => (
  <>
    <button>Before</button>
    <TreeView<Item>
      ariaLabel="Tree"
      navigationModel="tree"
      items={items}
      getItemId={item => item.id}
      getItemChildren={item => item.children}
      renderItem={item => ({ announcementLabel: item.id, content: item.content })}
      {...props}
    />
    <button>After</button>
  </>
);

function renderTreeView(props: Partial<TreeViewProps<Item>> = {}) {
  const { container, rerender } = render(<TestTreeView {...props} />);
  const wrapper = createWrapper(container).findTreeView()!;
  return { container, treeView: container.querySelector('ul')!, wrapper, rerender };
}

function readActiveElement() {
  return document.activeElement ? formatElement(document.activeElement) : null;
}

function formatElement(element: Element) {
  const tagName = element.tagName.toUpperCase();
  const text = element.textContent || element.getAttribute('aria-label') || element.getAttribute('data-testid') || '';
  return `${tagName}[${text}]`;
}

const findItem = (id: string) => createWrapper().findTreeView()!.findItemById(id)!.getElement();

describe('TreeView with navigationModel="tree"', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('tree items are a single tab stop with a roving tab index', () => {
    const { treeView } = renderTreeView();
    expect(findItem('parent').tabIndex).toBe(0);
    expect(findItem('leaf').tabIndex).toBe(-1);

    findItem('parent').focus();
    fireEvent.keyDown(findItem('parent'), { keyCode: KeyCode.down });
    expect(readActiveElement()).toBe('LI[Leaf action]');
    expect(findItem('leaf').tabIndex).toBe(0);
    expect(findItem('parent').tabIndex).toBe(-1);
    expect(treeView.querySelectorAll('li[tabindex="0"]')).toHaveLength(1);
  });

  test('the tree item gets the label and no separate focus target is rendered', () => {
    renderTreeView();
    expect(findItem('leaf').getAttribute('aria-label')).toBe('leaf');
    expect(findItem('leaf').querySelector('[role="group"][tabindex]')).toBeNull();
  });

  describe('moving between tree items', () => {
    test('up, down, home, end, page up and page down keys move between the visible tree items', () => {
      renderTreeView();

      findItem('text').focus();
      fireEvent.keyDown(findItem('text'), { keyCode: KeyCode.up });
      expect(readActiveElement()).toBe('LI[Leaf action]');

      fireEvent.keyDown(findItem('leaf'), { keyCode: KeyCode.end });
      expect(readActiveElement()).toBe('LI[Item 11]');

      fireEvent.keyDown(findItem('item-11'), { keyCode: KeyCode.pageUp });
      expect(readActiveElement()).toBe('LI[Item 1]');

      fireEvent.keyDown(findItem('item-1'), { keyCode: KeyCode.home });
      expect(readActiveElement()).toBe('LI[parent]');

      fireEvent.keyDown(findItem('parent'), { keyCode: KeyCode.pageDown });
      expect(readActiveElement()).toBe('LI[Item 6]');
    });

    test('left and right arrow keys only collapse and expand tree items with sub-items', () => {
      const onItemToggle = jest.fn();
      renderTreeView({ onItemToggle });

      findItem('leaf').focus();
      fireEvent.keyDown(findItem('leaf'), { keyCode: KeyCode.right });
      fireEvent.keyDown(findItem('leaf'), { keyCode: KeyCode.left });
      expect(onItemToggle).not.toHaveBeenCalled();
      expect(readActiveElement()).toBe('LI[Leaf action]');

      findItem('parent').focus();
      fireEvent.keyDown(findItem('parent'), { keyCode: KeyCode.left });
      expect(onItemToggle).not.toHaveBeenCalled();

      fireEvent.keyDown(findItem('parent'), { keyCode: KeyCode.right });
      expect(onItemToggle).toHaveBeenCalledWith(
        expect.objectContaining({ detail: expect.objectContaining({ id: 'parent', expanded: true }) })
      );
      expect(readActiveElement()).toBe('LI[parent]');
    });

    test('left arrow key collapses an expanded tree item and right arrow key does nothing on it', () => {
      const onItemToggle = jest.fn();
      renderTreeView({ expandedItems: ['parent'], onItemToggle });

      findItem('parent').focus();
      fireEvent.keyDown(findItem('parent'), { keyCode: KeyCode.right });
      expect(onItemToggle).not.toHaveBeenCalled();

      fireEvent.keyDown(findItem('parent'), { keyCode: KeyCode.left });
      expect(onItemToggle).toHaveBeenCalledWith(
        expect.objectContaining({ detail: expect.objectContaining({ id: 'parent', expanded: false }) })
      );
    });
  });

  describe('moving inside a tree item', () => {
    test('enter key focuses the toggle when it is the first element, otherwise the first element of the content', () => {
      renderTreeView();

      findItem('parent').focus();
      fireEvent.keyDown(findItem('parent'), { keyCode: KeyCode.enter });
      expect(readActiveElement()).toBe('BUTTON[parent]');

      findItem('leaf').focus();
      fireEvent.keyDown(findItem('leaf'), { keyCode: KeyCode.enter });
      expect(readActiveElement()).toBe('INPUT[Leaf input]');
    });

    test('enter key does nothing on a tree item without interactive elements', () => {
      renderTreeView();

      findItem('text').focus();
      fireEvent.keyDown(findItem('text'), { keyCode: KeyCode.enter });
      expect(readActiveElement()).toBe('LI[Text only]');
    });

    test('tab and shift+tab keys loop inside the tree item, and escape key returns focus to the tree item', () => {
      renderTreeView();

      findItem('leaf').focus();
      fireEvent.keyDown(findItem('leaf'), { keyCode: KeyCode.enter });
      expect(readActiveElement()).toBe('INPUT[Leaf input]');

      fireEvent.keyDown(screen.getByLabelText('Leaf input'), { keyCode: KeyCode.tab });
      expect(readActiveElement()).toBe('BUTTON[Leaf action]');

      fireEvent.keyDown(screen.getByRole('button', { name: 'Leaf action' }), { keyCode: KeyCode.tab });
      expect(readActiveElement()).toBe('INPUT[Leaf input]');

      fireEvent.keyDown(screen.getByLabelText('Leaf input'), { keyCode: KeyCode.tab, shiftKey: true });
      expect(readActiveElement()).toBe('BUTTON[Leaf action]');

      fireEvent.keyDown(screen.getByRole('button', { name: 'Leaf action' }), { keyCode: KeyCode.escape });
      expect(readActiveElement()).toBe('LI[Leaf action]');
    });

    test('enter and tab keys skip elements that are not tabbable, disabled or hidden', () => {
      renderTreeView();

      findItem('mixed').focus();
      fireEvent.keyDown(findItem('mixed'), { keyCode: KeyCode.enter });
      expect(readActiveElement()).toBe('BUTTON[First]');

      fireEvent.keyDown(screen.getByRole('button', { name: 'First' }), { keyCode: KeyCode.tab });
      expect(readActiveElement()).toBe('BUTTON[Second]');

      fireEvent.keyDown(screen.getByRole('button', { name: 'Second' }), { keyCode: KeyCode.tab });
      expect(readActiveElement()).toBe('BUTTON[First]');
    });

    test('tab key from an element inside an interactive element moves to the next interactive element', () => {
      renderTreeView();

      screen.getByRole('button', { name: 'First' }).focus();
      fireEvent.keyDown(screen.getByTestId('nested-span'), { keyCode: KeyCode.tab });
      expect(readActiveElement()).toBe('BUTTON[Second]');
    });

    test('tab key from a non-interactive element moves to the first interactive element of the tree item', () => {
      renderTreeView();

      findItem('mixed').focus();
      fireEvent.keyDown(screen.getByTestId('mixed-span'), { keyCode: KeyCode.tab });
      expect(readActiveElement()).toBe('BUTTON[First]');
    });

    test('tab key inside a tree item without interactive elements is left to the browser', () => {
      renderTreeView();

      const notPrevented = fireEvent.keyDown(screen.getByTestId('text-span'), { keyCode: KeyCode.tab });
      expect(notPrevented).toBe(true);
    });

    test('escape key on the toggle of an expanded tree item returns focus to the tree item', () => {
      renderTreeView({ expandedItems: ['parent'], onItemToggle: () => {} });

      findItem('parent').focus();
      fireEvent.keyDown(findItem('parent'), { keyCode: KeyCode.enter });
      expect(readActiveElement()).toBe('BUTTON[parent]');

      fireEvent.keyDown(document.activeElement!, { keyCode: KeyCode.escape });
      expect(readActiveElement()).toBe('LI[parent]');
    });

    test('escape key is left to the control when it has an expanded popup', () => {
      renderTreeView();

      screen.getByLabelText('Leaf input').focus();
      screen.getByLabelText('Leaf input').setAttribute('aria-expanded', 'true');
      fireEvent.keyDown(screen.getByLabelText('Leaf input'), { keyCode: KeyCode.escape });
      expect(readActiveElement()).toBe('INPUT[Leaf input]');
    });

    test('escape key is left to the control when the control handles it', () => {
      renderTreeView();

      screen.getByLabelText('Parent input').addEventListener('keydown', event => event.preventDefault());
      screen.getByLabelText('Parent input').focus();
      fireEvent.keyDown(screen.getByLabelText('Parent input'), { keyCode: KeyCode.escape });
      expect(readActiveElement()).toBe('INPUT[Parent input]');
    });
  });

  describe('moving in and out of the tree view', () => {
    test('tab key on a tree item removes the other elements from the tab order until the key press ends', () => {
      renderTreeView();

      findItem('mixed').focus();
      fireEvent.keyDown(findItem('mixed'), { keyCode: KeyCode.tab });
      expect(findItem('mixed').getAttribute('tabindex')).toBe('0');
      expect(findItem('text').getAttribute('tabindex')).toBe('-1');
      expect(screen.getByRole('button', { name: 'Second' }).getAttribute('tabindex')).toBe('-1');
      expect(screen.getByLabelText('Parent input').getAttribute('tabindex')).toBe('-1');

      jest.runOnlyPendingTimers();
      expect(findItem('mixed').getAttribute('tabindex')).toBe('0');
      expect(findItem('text').getAttribute('tabindex')).toBe('-1');
      expect(screen.getByRole('button', { name: 'Second' }).hasAttribute('tabindex')).toBe(false);
      expect(screen.getByRole('button', { name: 'Not tabbable' }).getAttribute('tabindex')).toBe('-1');
      expect(screen.getByLabelText('Parent input').hasAttribute('tabindex')).toBe(false);
    });

    test('when focus enters the tree view with tab key, it moves to the active tree item', () => {
      renderTreeView();
      findItem('text').focus();
      screen.getByRole('button', { name: 'Before' }).focus();

      fireEvent.keyDown(screen.getByRole('button', { name: 'Before' }), { keyCode: KeyCode.tab });
      screen.getByLabelText('Parent input').focus();
      expect(readActiveElement()).toBe('LI[Text only]');
    });

    test('when focus enters the tree item itself with tab key, it stays there', () => {
      renderTreeView();
      screen.getByRole('button', { name: 'Before' }).focus();

      fireEvent.keyDown(screen.getByRole('button', { name: 'Before' }), { keyCode: KeyCode.tab });
      findItem('text').focus();
      expect(readActiveElement()).toBe('LI[Text only]');
      expect(findItem('text').tabIndex).toBe(0);
    });

    test('when focus enters an element inside the tree view with the pointer, it stays there', () => {
      renderTreeView();
      screen.getByRole('button', { name: 'Before' }).focus();

      fireEvent.keyDown(screen.getByRole('button', { name: 'Before' }), { keyCode: KeyCode.tab });
      fireEvent.pointerDown(document.body);
      screen.getByLabelText('Parent input').focus();
      expect(readActiveElement()).toBe('INPUT[Parent input]');
      expect(findItem('parent').tabIndex).toBe(0);
    });

    test('when focus moves inside the tree view with tab key, it is not redirected', () => {
      renderTreeView();
      findItem('text').focus();
      screen.getByRole('button', { name: 'First' }).focus();

      fireEvent.keyDown(screen.getByRole('button', { name: 'First' }), { keyCode: KeyCode.tab });
      expect(readActiveElement()).toBe('BUTTON[Second]');
      expect(findItem('mixed').tabIndex).toBe(0);
    });

    test('ignores focus and key events that do not come from a tree item', () => {
      const { treeView } = renderTreeView();
      findItem('text').focus();

      fireEvent.focusIn(treeView);
      fireEvent.keyDown(treeView, { keyCode: KeyCode.down });
      fireEvent.focusIn(screen.getByTestId('svg'));
      fireEvent.keyDown(screen.getByTestId('svg'), { keyCode: KeyCode.escape });

      expect(readActiveElement()).toBe('LI[Text only]');
      expect(findItem('text').tabIndex).toBe(0);
    });
  });

  describe('removing tree items', () => {
    test('when the focused tree item is removed, focus moves to the tree item that takes its place', () => {
      const { rerender } = renderTreeView();
      findItem('text').focus();

      rerender(<TestTreeView items={items.filter(item => item.id !== 'text')} />);
      jest.runOnlyPendingTimers();
      expect(readActiveElement()).toBe('LI[LabelNot tabbableDisabledHiddenFirstSecond]');
      expect(findItem('mixed').tabIndex).toBe(0);
    });

    test('when the focused tree item is removed while focus is elsewhere, focus does not move', () => {
      const { rerender } = renderTreeView();
      findItem('text').focus();

      rerender(<TestTreeView items={items.filter(item => item.id !== 'text')} />);
      screen.getByRole('button', { name: 'After' }).focus();
      jest.runOnlyPendingTimers();
      expect(readActiveElement()).toBe('BUTTON[After]');
      expect(findItem('mixed').tabIndex).toBe(0);
    });

    test('when all tree items are removed, nothing is focused', () => {
      const { rerender } = renderTreeView();
      findItem('text').focus();

      rerender(<TestTreeView items={[]} />);
      jest.runOnlyPendingTimers();
      expect(document.activeElement).toBe(document.body);
    });
  });

  describe('TreeKeyboardNavigationProcessor', () => {
    test('does not throw when used before it is initialized', () => {
      const processor = new TreeKeyboardNavigationProcessor();
      expect(() => {
        processor.refresh();
        jest.runOnlyPendingTimers();
        processor.cleanup();
      }).not.toThrow();
    });

    test('the provider does nothing when there is no tree view', () => {
      const { container } = render(
        <TreeKeyboardNavigationProvider getTreeView={() => null}>
          <button>Content</button>
        </TreeKeyboardNavigationProvider>
      );
      expect(container.querySelector('button')).not.toBeNull();
    });
  });
});
