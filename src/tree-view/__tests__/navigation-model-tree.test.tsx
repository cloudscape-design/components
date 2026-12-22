// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';

import createWrapper from '../../../lib/components/test-utils/dom';
import TreeView, { TreeViewProps } from '../../../lib/components/tree-view';
import {
  TreeKeyboardNavigationProcessor,
  TreeKeyboardNavigationProvider,
} from '../../../lib/components/tree-view/keyboard-navigation';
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
  Home: KeyCode.home,
  End: KeyCode.end,
  PageUp: KeyCode.pageUp,
  PageDown: KeyCode.pageDown,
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

describe('TreeKeyboardNavigationProcessor', () => {
  test('does not throw when used before it is initialized', () => {
    const processor = new TreeKeyboardNavigationProcessor();
    expect(() => {
      processor.refresh();
      act(() => jest.runOnlyPendingTimers());
      processor.cleanup();
    }).not.toThrow();
  });

  test('the provider does nothing when there is no tree view', () => {
    const { container } = render(
      <TreeKeyboardNavigationProvider getTreeView={() => null}>
        <button>content</button>
      </TreeKeyboardNavigationProvider>
    );
    expect(container.querySelector('button')).not.toBeNull();
  });
});

describe('navigationModel="tree"', () => {
  interface RichItem {
    id: string;
    content: React.ReactNode;
    children?: RichItem[];
  }

  const richItems: RichItem[] = [
    {
      id: 'parent',
      content: <input aria-label="parent input" />,
      children: [{ id: 'child', content: <input aria-label="child input" /> }],
    },
    { id: 'text', content: <span data-testid="text-span">Text only</span> },
    {
      id: 'mixed',
      content: (
        <div>
          <span data-testid="mixed-span">Label</span>
          <button tabIndex={-1}>not tabbable</button>
          <button disabled={true} tabIndex={0}>
            disabled
          </button>
          <div aria-hidden="true">
            <button>hidden</button>
          </div>
          <button>
            <span data-testid="nested-span">first</span>
          </button>
          <button>second</button>
          <svg data-testid="svg" />
        </div>
      ),
    },
    ...Array.from({ length: 12 }, (_, index) => ({ id: `item-${index}`, content: `Item ${index}` })),
  ];

  function RichTree({ items = richItems, ...props }: Partial<TreeViewProps<RichItem>>) {
    return (
      <>
        <button>before</button>
        <TreeView<RichItem>
          ariaLabel="Tree"
          navigationModel="tree"
          items={items}
          getItemId={item => item.id}
          getItemChildren={item => item.children}
          renderItem={item => ({ announcementLabel: item.id, content: item.content })}
          {...props}
        />
        <button>after</button>
      </>
    );
  }

  function renderRichTree(props: Partial<TreeViewProps<RichItem>> = {}) {
    const result = render(<RichTree {...props} />);
    const wrapper = createWrapper(result.container).findTreeView()!;
    const item = (id: string) => wrapper.findItemById(id)!.getElement();
    const button = (text: string) => screen.getByRole('button', { name: text });
    return { ...result, wrapper, item, button };
  }

  test('Up, Down, Home, End, Page Up and Page Down move between the visible tree items', () => {
    const { item } = renderRichTree();

    act(() => item('text').focus());
    keydown('ArrowUp');
    expect(document.activeElement).toBe(item('parent'));
    keydown('End');
    expect(document.activeElement).toBe(item('item-11'));
    keydown('PageUp');
    expect(document.activeElement).toBe(item('item-1'));
    keydown('Home');
    expect(document.activeElement).toBe(item('parent'));
    keydown('PageDown');
    expect(document.activeElement).toBe(item('item-7'));
  });

  test('Left collapses an expanded tree item and Right does nothing on it', () => {
    const onItemToggle = jest.fn();
    const { item } = renderRichTree({ expandedItems: ['parent'], onItemToggle });

    act(() => item('parent').focus());
    keydown('ArrowRight');
    expect(onItemToggle).not.toHaveBeenCalled();
    keydown('ArrowLeft');
    expect(onItemToggle).toHaveBeenCalledWith(
      expect.objectContaining({ detail: expect.objectContaining({ id: 'parent', expanded: false }) })
    );
  });

  test('Enter does nothing on a tree item without interactive elements', () => {
    const { item } = renderRichTree();
    act(() => item('text').focus());
    keydown('Enter');
    expect(document.activeElement).toBe(item('text'));
  });

  test('Enter and Tab skip elements that are not tabbable, disabled or hidden', () => {
    const { item, button } = renderRichTree();

    act(() => item('mixed').focus());
    keydown('Enter');
    expect(document.activeElement).toBe(button('first'));
    keydown('Tab');
    expect(document.activeElement).toBe(button('second'));
    keydown('Tab');
    expect(document.activeElement).toBe(button('first'));
  });

  test('Tab from an element inside an interactive element moves to the next interactive element', () => {
    const { button } = renderRichTree();
    act(() => button('first').focus());
    fireEvent.keyDown(screen.getByTestId('nested-span'), { key: 'Tab', keyCode: KeyCode.tab });
    expect(document.activeElement).toBe(button('second'));
  });

  test('Tab from a non-interactive element inside the tree item moves to its first interactive element', () => {
    const { item, button } = renderRichTree();
    act(() => item('mixed').focus());
    fireEvent.keyDown(screen.getByTestId('mixed-span'), { key: 'Tab', keyCode: KeyCode.tab });
    expect(document.activeElement).toBe(button('first'));
  });

  test('Tab inside a tree item without interactive elements is left to the browser', () => {
    renderRichTree();
    const event = fireEvent.keyDown(screen.getByTestId('text-span'), { key: 'Tab', keyCode: KeyCode.tab });
    expect(event).toBe(true);
  });

  test('Escape on the toggle of an expanded tree item returns focus to the tree item', () => {
    const { item } = renderRichTree({ expandedItems: ['parent'], onItemToggle: () => {} });

    act(() => item('parent').focus());
    keydown('Enter');
    expect(document.activeElement?.getAttribute('aria-expanded')).toBe('true');
    keydown('Escape');
    expect(document.activeElement).toBe(item('parent'));
  });

  test('Escape is left to the control when the control handles it', () => {
    const { item } = renderRichTree();
    const input = screen.getByLabelText('parent input');
    input.addEventListener('keydown', event => event.preventDefault());

    act(() => input.focus());
    keydown('Escape');
    expect(document.activeElement).toBe(input);
    expect(document.activeElement).not.toBe(item('parent'));
  });

  test('Tab on a tree item removes the other elements of the tree view from the tab order until the key press ends', () => {
    const { item, button } = renderRichTree();

    act(() => item('mixed').focus());
    keydown('Tab');
    expect(item('mixed').getAttribute('tabindex')).toBe('0');
    expect(item('text').getAttribute('tabindex')).toBe('-1');
    expect(button('second').getAttribute('tabindex')).toBe('-1');
    expect(screen.getByLabelText('parent input').getAttribute('tabindex')).toBe('-1');

    act(() => jest.runOnlyPendingTimers());
    expect(item('mixed').getAttribute('tabindex')).toBe('0');
    expect(item('text').getAttribute('tabindex')).toBe('-1');
    expect(button('second').hasAttribute('tabindex')).toBe(false);
    expect(button('not tabbable').getAttribute('tabindex')).toBe('-1');
    expect(screen.getByLabelText('parent input').hasAttribute('tabindex')).toBe(false);
  });

  test('when focus enters the tree view with Tab, it moves to the active tree item', () => {
    const { item, button } = renderRichTree();
    act(() => item('text').focus());
    act(() => button('before').focus());

    keydown('Tab');
    act(() => screen.getByLabelText('parent input').focus());
    expect(document.activeElement).toBe(item('text'));
  });

  test('when focus enters the tree item itself with Tab, it stays there', () => {
    const { item, button } = renderRichTree();
    act(() => button('before').focus());

    keydown('Tab');
    act(() => item('text').focus());
    expect(document.activeElement).toBe(item('text'));
    expect(item('text').tabIndex).toBe(0);
  });

  test('when focus enters an element inside the tree view with the pointer, it stays there', () => {
    const { item, button } = renderRichTree();
    act(() => button('before').focus());

    keydown('Tab');
    fireEvent.pointerDown(document.body);
    act(() => screen.getByLabelText('parent input').focus());
    expect(document.activeElement).toBe(screen.getByLabelText('parent input'));
    expect(item('parent').tabIndex).toBe(0);
  });

  test('when focus moves inside the tree view with Tab, it is not redirected', () => {
    const { item, button } = renderRichTree();
    act(() => item('text').focus());
    act(() => button('first').focus());

    keydown('Tab');
    expect(document.activeElement).toBe(button('second'));
    expect(item('mixed').tabIndex).toBe(0);
  });

  test('ignores focus and key events that do not come from a tree item', () => {
    const { item, wrapper } = renderRichTree();
    act(() => item('text').focus());
    const treeView = wrapper.find('[role="tree"]')!.getElement();

    fireEvent.focusIn(treeView);
    fireEvent.keyDown(treeView, { key: 'ArrowDown', keyCode: KeyCode.down });
    fireEvent.focusIn(screen.getByTestId('svg'));
    fireEvent.keyDown(screen.getByTestId('svg'), { key: 'Escape', keyCode: KeyCode.escape });

    expect(document.activeElement).toBe(item('text'));
    expect(item('text').tabIndex).toBe(0);
  });

  test('when the focused tree item is removed, focus moves to the tree item that takes its place', () => {
    const { item, rerender } = renderRichTree();
    act(() => item('text').focus());

    rerender(<RichTree items={richItems.filter(i => i.id !== 'text')} />);
    act(() => jest.runOnlyPendingTimers());
    expect(document.activeElement).toBe(item('mixed'));
    expect(item('mixed').tabIndex).toBe(0);
  });

  test('when the focused tree item is removed while focus is elsewhere, focus does not move', () => {
    const { item, button, rerender } = renderRichTree();
    act(() => item('text').focus());

    rerender(<RichTree items={richItems.filter(i => i.id !== 'text')} />);
    act(() => button('after').focus());
    act(() => jest.runOnlyPendingTimers());
    expect(document.activeElement).toBe(button('after'));
    expect(item('mixed').tabIndex).toBe(0);
  });

  test('when all tree items are removed, nothing is focused', () => {
    const { item, rerender } = renderRichTree();
    act(() => item('text').focus());

    rerender(<RichTree items={[]} />);
    act(() => jest.runOnlyPendingTimers());
    expect(document.activeElement).toBe(document.body);
  });
});
