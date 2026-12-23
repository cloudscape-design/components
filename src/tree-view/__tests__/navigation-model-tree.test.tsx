// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import React from 'react';
import { createPortal } from 'react-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

import ButtonDropdown from '../../../lib/components/button-dropdown';
import Select from '../../../lib/components/select';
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
        <input disabled={true} tabIndex={0} aria-label="Disabled input" />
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
  {
    id: 'between',
    content: (
      <div>
        <button>Before span</button>
        <span tabIndex={-1} data-testid="between-span">
          Between
        </span>
        <button>After span</button>
      </div>
    ),
  },
  {
    id: 'radios',
    content: (
      <div>
        <input type="radio" name="size" value="small" aria-label="Small" />
        <input type="radio" name="size" value="large" aria-label="Large" defaultChecked={true} />
        <input type="radio" name="color" value="red" aria-label="Red" />
        <input type="radio" name="color" value="blue" aria-label="Blue" />
        <button>Radio action</button>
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
      expect(readActiveElement()).toBe('LI[Item 4]');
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

    test('right arrow key moves to the first sub-item of an expanded tree item, and left arrow key back to the parent', () => {
      const onItemToggle = jest.fn();
      renderTreeView({ expandedItems: ['parent'], onItemToggle });

      findItem('parent').focus();
      fireEvent.keyDown(findItem('parent'), { keyCode: KeyCode.right });
      expect(readActiveElement()).toBe('LI[child]');

      fireEvent.keyDown(findItem('child'), { keyCode: KeyCode.left });
      expect(readActiveElement()).toBe('LI[parent]');
      expect(onItemToggle).not.toHaveBeenCalled();
    });

    test('left arrow key collapses an expanded tree item', () => {
      const onItemToggle = jest.fn();
      renderTreeView({ expandedItems: ['parent'], onItemToggle });

      findItem('parent').focus();
      fireEvent.keyDown(findItem('parent'), { keyCode: KeyCode.left });
      expect(onItemToggle).toHaveBeenCalledWith(
        expect.objectContaining({ detail: expect.objectContaining({ id: 'parent', expanded: false }) })
      );
      expect(readActiveElement()).toBe('LI[parent]');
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

    test('tab and shift+tab keys from a non-tabbable element move to the next and previous interactive element', () => {
      renderTreeView();

      screen.getByTestId('between-span').focus();
      fireEvent.keyDown(screen.getByTestId('between-span'), { keyCode: KeyCode.tab });
      expect(readActiveElement()).toBe('BUTTON[After span]');

      screen.getByTestId('between-span').focus();
      fireEvent.keyDown(screen.getByTestId('between-span'), { keyCode: KeyCode.tab, shiftKey: true });
      expect(readActiveElement()).toBe('BUTTON[Before span]');
    });

    test('a named radio group is one tab stop: its checked radio, or its first radio when none is checked', () => {
      renderTreeView();

      findItem('radios').focus();
      fireEvent.keyDown(findItem('radios'), { keyCode: KeyCode.enter });
      expect(readActiveElement()).toBe('INPUT[Large]');

      fireEvent.keyDown(screen.getByLabelText('Large'), { keyCode: KeyCode.tab });
      expect(readActiveElement()).toBe('INPUT[Red]');

      fireEvent.keyDown(screen.getByLabelText('Red'), { keyCode: KeyCode.tab });
      expect(readActiveElement()).toBe('BUTTON[Radio action]');

      fireEvent.keyDown(screen.getByRole('button', { name: 'Radio action' }), { keyCode: KeyCode.tab });
      expect(readActiveElement()).toBe('INPUT[Large]');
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

    test('escape key on an expanded control returns focus to the tree item when the control does not handle it', () => {
      renderTreeView();

      screen.getByLabelText('Leaf input').focus();
      screen.getByLabelText('Leaf input').setAttribute('aria-expanded', 'true');
      fireEvent.keyDown(screen.getByLabelText('Leaf input'), { keyCode: KeyCode.escape });
      expect(readActiveElement()).toBe('LI[Leaf action]');
    });

    test('escape key returns focus to the tree item when the control only cancels its default action', () => {
      const onKeyDown = jest.fn((event: React.KeyboardEvent) => event.preventDefault());
      renderTreeView({
        items: [{ id: 'react', content: <input aria-label="React input" onKeyDown={onKeyDown} /> }],
      });

      screen.getByLabelText('React input').focus();
      fireEvent.keyDown(screen.getByLabelText('React input'), { keyCode: KeyCode.escape });
      expect(onKeyDown).toHaveBeenCalled();
      expect(readActiveElement()).toBe('LI[react]');
    });

    test('escape key is left to the control when its React handler stops it', () => {
      renderTreeView({
        items: [
          { id: 'react', content: <input aria-label="React input" onKeyDown={event => event.stopPropagation()} /> },
        ],
      });

      screen.getByLabelText('React input').focus();
      fireEvent.keyDown(screen.getByLabelText('React input'), { keyCode: KeyCode.escape });
      expect(readActiveElement()).toBe('INPUT[React input]');
    });

    test('escape key is left to the control when the control handles it', () => {
      renderTreeView();

      screen.getByLabelText('Parent input').addEventListener('keydown', event => event.stopPropagation());
      screen.getByLabelText('Parent input').focus();
      fireEvent.keyDown(screen.getByLabelText('Parent input'), { keyCode: KeyCode.escape });
      expect(readActiveElement()).toBe('INPUT[Parent input]');
    });

    test('escape key is handled before the handlers of ancestors, such as a modal', () => {
      const onAncestorKeyDown = jest.fn();
      render(
        <div onKeyDown={event => onAncestorKeyDown(event.keyCode)}>
          <TestTreeView />
        </div>
      );

      screen.getByLabelText('Leaf input').focus();
      fireEvent.keyDown(screen.getByLabelText('Leaf input'), { keyCode: KeyCode.escape });
      expect(readActiveElement()).toBe('LI[Leaf action]');
      expect(onAncestorKeyDown).not.toHaveBeenCalled();

      fireEvent.keyDown(findItem('leaf'), { keyCode: KeyCode.escape });
      expect(onAncestorKeyDown).toHaveBeenCalledWith(KeyCode.escape);
    });

    test('escape key returns focus to the tree item from a closed select, but first closes an open select', () => {
      renderTreeView({
        items: [
          {
            id: 'select',
            content: (
              <Select
                ariaLabel="Select"
                selectedOption={null}
                options={[{ value: 'first' }, { value: 'second' }]}
                onChange={() => {}}
              />
            ),
          },
        ],
      });
      const select = createWrapper().findSelect()!;

      const trigger = select.findTrigger().getElement();
      trigger.focus();
      select.openDropdown();
      expect(select.findDropdown().findOpenDropdown()).not.toBe(null);
      fireEvent.keyDown(document.activeElement!, { keyCode: KeyCode.escape });
      expect(select.findDropdown().findOpenDropdown()).toBe(null);
      expect(document.activeElement).not.toBe(findItem('select'));

      trigger.focus();
      fireEvent.keyDown(trigger, { keyCode: KeyCode.escape });
      expect(document.activeElement).toBe(findItem('select'));
    });

    test('escape key returns focus to the tree item from a closed button dropdown', () => {
      renderTreeView({
        items: [
          {
            id: 'actions',
            content: <ButtonDropdown items={[{ id: 'first', text: 'First' }]}>Actions</ButtonDropdown>,
          },
        ],
      });
      const trigger = createWrapper().findButtonDropdown()!.findNativeButton().getElement();

      trigger.focus();
      fireEvent.keyDown(trigger, { keyCode: KeyCode.escape });
      expect(document.activeElement).toBe(findItem('actions'));
    });

    test('escape key from portalled content of a control returns focus to the tree item', () => {
      const Portalled = () => {
        const [open, setOpen] = React.useState(false);
        return (
          <>
            <button id="portal-trigger" onClick={() => setOpen(true)}>
              Open portal
            </button>
            {open &&
              createPortal(
                <div data-awsui-referrer-id="portal-trigger">
                  <button>Portalled</button>
                </div>,
                document.body
              )}
          </>
        );
      };
      renderTreeView({ items: [{ id: 'portal', content: <Portalled /> }] });

      fireEvent.click(screen.getByText('Open portal'));
      screen.getByText('Portalled').focus();
      fireEvent.keyDown(screen.getByText('Portalled'), { keyCode: KeyCode.escape });
      expect(document.activeElement).toBe(findItem('portal'));
    });

    test('tab key is left to a control that consumes it', () => {
      renderTreeView({
        items: [
          {
            id: 'editor',
            content: (
              <div>
                <textarea aria-label="Editor" onKeyDown={event => event.preventDefault()} />
                <button onKeyDown={event => event.stopPropagation()}>Stopping</button>
                <button>Last</button>
              </div>
            ),
          },
        ],
      });

      screen.getByLabelText('Editor').focus();
      fireEvent.keyDown(screen.getByLabelText('Editor'), { keyCode: KeyCode.tab });
      expect(readActiveElement()).toBe('TEXTAREA[Editor]');

      screen.getByText('Stopping').focus();
      fireEvent.keyDown(screen.getByText('Stopping'), { keyCode: KeyCode.tab });
      expect(readActiveElement()).toBe('BUTTON[Stopping]');

      fireEvent.keyDown(screen.getByText('Last'), { keyCode: KeyCode.tab });
      expect(readActiveElement()).toBe('TEXTAREA[Editor]');
    });

    test('tab key from an interactive element inside another one moves to the next interactive element', () => {
      renderTreeView({
        items: [
          {
            id: 'dialog',
            content: (
              <div tabIndex={0} role="dialog" aria-label="Dialog">
                <button>Previous</button>
                <button>Next</button>
              </div>
            ),
          },
        ],
      });

      screen.getByText('Previous').focus();
      fireEvent.keyDown(screen.getByText('Previous'), { keyCode: KeyCode.tab });
      expect(readActiveElement()).toBe('BUTTON[Next]');

      fireEvent.keyDown(screen.getByText('Next'), { keyCode: KeyCode.tab, shiftKey: true });
      expect(readActiveElement()).toBe('BUTTON[Previous]');
    });
  });

  describe('moving in and out of the tree view', () => {
    test('while focus is outside the tree view, the elements inside tree items are not in the tab order', () => {
      renderTreeView();

      expect(findItem('parent').getAttribute('tabindex')).toBe('0');
      expect(screen.getByLabelText('Parent input').getAttribute('tabindex')).toBe('-1');
      expect(screen.getByRole('button', { name: 'Second' }).getAttribute('tabindex')).toBe('-1');

      // Focus enters the tree view with the pointer or programmatically.
      screen.getByLabelText('Parent input').focus();
      expect(readActiveElement()).toBe('INPUT[Parent input]');
      expect(findItem('parent').tabIndex).toBe(0);
      expect(screen.getByLabelText('Parent input').hasAttribute('tabindex')).toBe(false);
      expect(screen.getByRole('button', { name: 'Second' }).hasAttribute('tabindex')).toBe(false);
      expect(screen.getByRole('button', { name: 'Not tabbable' }).getAttribute('tabindex')).toBe('-1');
      expect(screen.getByTestId('between-span').getAttribute('tabindex')).toBe('-1');
    });

    test('when focus leaves the tree view, the elements inside tree items leave the tab order', () => {
      renderTreeView();

      screen.getByLabelText('Parent input').focus();
      screen.getByRole('button', { name: 'After' }).focus();
      expect(screen.getByLabelText('Parent input').getAttribute('tabindex')).toBe('-1');
      expect(screen.getByRole('button', { name: 'Not tabbable' }).getAttribute('tabindex')).toBe('-1');

      findItem('mixed').focus();
      expect(screen.getByRole('button', { name: 'Not tabbable' }).getAttribute('tabindex')).toBe('-1');
      expect(screen.getByRole('button', { name: 'Second' }).hasAttribute('tabindex')).toBe(false);
    });

    test('tab key on a tree item removes the elements inside tree items from the tab order', () => {
      renderTreeView();

      findItem('mixed').focus();
      fireEvent.keyDown(findItem('mixed'), { keyCode: KeyCode.tab });
      expect(findItem('mixed').getAttribute('tabindex')).toBe('0');
      expect(findItem('text').getAttribute('tabindex')).toBe('-1');
      expect(screen.getByRole('button', { name: 'Second' }).getAttribute('tabindex')).toBe('-1');

      screen.getByRole('button', { name: 'After' }).focus();
      jest.runOnlyPendingTimers();
      expect(screen.getByRole('button', { name: 'Second' }).getAttribute('tabindex')).toBe('-1');
    });

    test('when the tab key press on a tree item is canceled, the elements return to the tab order', () => {
      renderTreeView();

      findItem('mixed').focus();
      fireEvent.keyDown(findItem('mixed'), { keyCode: KeyCode.tab });
      jest.runOnlyPendingTimers();
      expect(readActiveElement()).toBe('LI[LabelNot tabbableDisabledHiddenFirstSecond]');
      expect(screen.getByRole('button', { name: 'Second' }).hasAttribute('tabindex')).toBe(false);
      expect(screen.getByRole('button', { name: 'Not tabbable' }).getAttribute('tabindex')).toBe('-1');
    });

    test('when focus is lost to the page body, the elements inside tree items leave the tab order', () => {
      renderTreeView();

      screen.getByLabelText('Parent input').focus();
      screen.getByLabelText('Parent input').blur();
      jest.runOnlyPendingTimers();
      expect(screen.getByLabelText('Parent input').getAttribute('tabindex')).toBe('-1');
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

    test('an element with focus before the navigation is initialized makes its tree item active', () => {
      render(
        <TestTreeView items={[...items, { id: 'auto', content: <input aria-label="Auto input" autoFocus={true} /> }]} />
      );
      jest.runOnlyPendingTimers();

      expect(readActiveElement()).toBe('INPUT[Auto input]');
      expect(findItem('auto').tabIndex).toBe(0);
      expect(findItem('parent').tabIndex).toBe(-1);
      expect(screen.getByLabelText('Auto input').tabIndex).toBe(0);
    });

    test('focus moving to portalled content of a control does not leave the tree view', () => {
      const Portalled = () =>
        createPortal(
          <div data-awsui-referrer-id="portal-owner">
            <button>Portalled</button>
          </div>,
          document.body
        );
      renderTreeView({
        items: [
          {
            id: 'portal',
            content: (
              <div>
                <button id="portal-owner">Owner</button>
                <Portalled />
              </div>
            ),
          },
        ],
      });

      screen.getByText('Owner').focus();
      screen.getByText('Portalled').focus();
      jest.runOnlyPendingTimers();
      expect(screen.getByText('Owner').tabIndex).toBe(0);
      expect(findItem('portal').tabIndex).toBe(0);

      screen.getByText('Before').focus();
      jest.runOnlyPendingTimers();
      expect(screen.getByText('Owner').tabIndex).toBe(-1);
    });

    test('elements that a tree item adds without a render of the tree view leave the tab order', async () => {
      let show: () => void = () => {};
      const Stateful = () => {
        const [visible, setVisible] = React.useState(false);
        show = () => setVisible(true);
        return visible ? <input aria-label="Late input" /> : <span>Not yet</span>;
      };
      renderTreeView({ items: [{ id: 'stateful', content: <Stateful /> }] });

      act(() => show());
      await act(async () => {});
      expect(screen.getByLabelText('Late input').tabIndex).toBe(-1);

      findItem('stateful').focus();
      expect(screen.getByLabelText('Late input').tabIndex).toBe(0);
    });

    test('a tab index that a control gets while it is out of the tab order is restored', async () => {
      const Control = ({ tabIndex }: { tabIndex: number }) => <button tabIndex={tabIndex}>Control</button>;
      const getItems = (tabIndex: number) => [{ id: 'control', content: <Control tabIndex={tabIndex} /> }];
      const { rerender } = renderTreeView({ items: getItems(0) });
      jest.runOnlyPendingTimers();
      expect(screen.getByText('Control').tabIndex).toBe(-1);

      rerender(<TestTreeView items={getItems(-1)} />);
      await act(async () => {});
      jest.runOnlyPendingTimers();
      rerender(<TestTreeView items={getItems(-1)} />);
      await act(async () => {});

      findItem('control').focus();
      expect(screen.getByText('Control').tabIndex).toBe(-1);
    });

    test('elements that are removed from the DOM are forgotten', () => {
      const init = jest.spyOn(TreeKeyboardNavigationProcessor.prototype, 'init');
      const { rerender } = renderTreeView();
      jest.runOnlyPendingTimers();
      const processor = init.mock.contexts[0] as any;
      const removedFromTabOrder = processor.removedFromTabOrder as Map<HTMLElement, null | string>;
      const input = screen.getByLabelText('Parent input');
      expect(removedFromTabOrder.has(input)).toBe(true);

      rerender(<TestTreeView items={items.filter(item => item.id !== 'parent')} />);
      jest.runOnlyPendingTimers();
      expect(removedFromTabOrder.has(input)).toBe(false);
      jest.restoreAllMocks();
    });

    test('elements that are hidden while focus is outside the tree view stay out of the tab order when revealed', async () => {
      const checkVisibility = jest.fn(function (this: HTMLElement) {
        return !this.closest('[hidden]');
      });
      (HTMLElement.prototype as any).checkVisibility = checkVisibility;
      try {
        let reveal: () => void = () => {};
        const Revealing = () => {
          const [visible, setVisible] = React.useState(false);
          reveal = () => setVisible(true);
          return (
            <div hidden={!visible}>
              <button>Revealed</button>
            </div>
          );
        };
        renderTreeView({ items: [{ id: 'revealing', content: <Revealing /> }] });
        jest.runOnlyPendingTimers();

        act(() => reveal());
        await act(async () => {});
        expect(screen.getByText('Revealed').getAttribute('tabindex')).toBe('-1');

        findItem('revealing').focus();
        expect(screen.getByText('Revealed').getAttribute('tabindex')).toBe(null);
      } finally {
        delete (HTMLElement.prototype as any).checkVisibility;
      }
    });

    test('a tab index that a control gets right before focus enters the tree view is restored', () => {
      const getItems = (tabIndex?: number) => [
        { id: 'control', content: <button tabIndex={tabIndex}>Control</button> },
      ];
      const { rerender } = renderTreeView({ items: getItems() });
      jest.runOnlyPendingTimers();

      rerender(<TestTreeView items={getItems(-1)} />);
      findItem('control').focus();
      expect(screen.getByText('Control').getAttribute('tabindex')).toBe('-1');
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

    test('when the focused element inside a remaining tree item is removed, focus moves to the tree item', () => {
      const withInput = [{ id: 'single', content: <input aria-label="Removed input" /> }];
      const withoutInput = [{ id: 'single', content: 'No input' }];
      const { rerender } = renderTreeView({ items: withInput });
      screen.getByLabelText('Removed input').focus();

      rerender(<TestTreeView items={withoutInput} />);
      jest.runOnlyPendingTimers();
      expect(readActiveElement()).toBe('LI[No input]');
    });

    test('when the active tree item is removed before the tree view was focused, focus does not move', () => {
      const { rerender } = renderTreeView();

      rerender(<TestTreeView items={items.filter(item => item.id !== 'parent')} />);
      jest.runOnlyPendingTimers();
      expect(document.activeElement).toBe(document.body);
      expect(findItem('leaf').tabIndex).toBe(0);
    });

    test('when a tree item removes its focused element without a render of the tree view, focus moves to the tree item', async () => {
      const Removing = () => {
        const [editing, setEditing] = React.useState(false);
        return editing ? <span>Editing</span> : <button onClick={() => setEditing(true)}>Edit</button>;
      };
      renderTreeView({ items: [{ id: 'removing', content: <Removing /> }] });

      screen.getByText('Edit').focus();
      fireEvent.click(screen.getByText('Edit'));
      await act(async () => {});
      expect(document.activeElement).toBe(findItem('removing'));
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
