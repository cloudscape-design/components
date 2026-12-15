// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { AutoScrollOptions, TraversalOrder } from '@dnd-kit/core';
import { act, fireEvent, render, waitFor } from '@testing-library/react';

import TestI18nProvider from '../../../lib/components/i18n/testing';
import List, { ListProps } from '../../../lib/components/list';
import createWrapper from '../../../lib/components/test-utils/dom';
import InternalDragHandleWrapper from '../../../lib/components/test-utils/dom/internal/drag-handle';

const mockDndContextAutoScroll: { current: AutoScrollOptions | undefined } = { current: undefined };

jest.mock('@dnd-kit/core', () => {
  const actual = jest.requireActual('@dnd-kit/core');
  const { createElement } = jest.requireActual('react');
  return {
    ...actual,
    DndContext: (props: { autoScroll?: AutoScrollOptions }) => {
      mockDndContextAutoScroll.current = props.autoScroll;
      return createElement(actual.DndContext, props);
    },
  };
});

interface Item {
  id: string;
  content: string;
}
const defaultItems: Item[] = [
  { id: 'item1', content: 'Item 1' },
  { id: 'item2', content: 'Item 2' },
  { id: 'item3', content: 'Item 3' },
];

const i18nMessages = {
  list: {
    dragHandleAriaLabel: 'Drag handle',
    dragHandleAriaDescription:
      "Use Space or Enter to activate drag for an item, then use the arrow keys to move the item's position. To complete the position move, use Space or Enter, or to discard the move, use Escape.",
    liveAnnouncementDndStarted: 'Picked up item at position {position} of {total}',
    liveAnnouncementDndDiscarded: 'Reordering canceled',
    liveAnnouncementDndItemReordered:
      '{isInitialPosition, select, true {Moving item back to position {currentPosition} of {total}} false {Moving item to position {currentPosition} of {total}} other {}}',
    liveAnnouncementDndItemCommitted:
      '{isInitialPosition, select, true {Item moved back to its original position {initialPosition} of {total}} false {Item moved from position {initialPosition} to position {finalPosition} of {total}} other {}}',
  },
};

const ControlledList = (props: ListProps<Item>) => {
  const [items, setItems] = React.useState(props.items);

  const onSortingChange: ListProps<Item>['onSortingChange'] = event => {
    setItems(event.detail.items);
    props.onSortingChange?.(event);
  };

  return (
    <TestI18nProvider messages={i18nMessages}>
      <List {...props} items={items} onSortingChange={onSortingChange} />
    </TestI18nProvider>
  );
};

function pressKey(element: HTMLElement, key: string) {
  fireEvent.keyDown(element, { key, code: key });
}

async function expectAnnouncement(announcement: string) {
  await new Promise(resolve => setTimeout(resolve, 0));
  const liveRegion = createWrapper().find('[aria-live="assertive"]');
  expect(liveRegion!.getElement()).toHaveTextContent(announcement);
}

describe('List - Sortable', () => {
  const renderSortableList = (props: Partial<ListProps<Item>> = {}) => {
    const defaultProps = {
      items: defaultItems,
      renderItem: (item: Item) => ({ id: item.id, content: item.content }),
      sortable: true,
      onSortingChange: jest.fn(),
    };
    const renderResult = render(<ControlledList {...defaultProps} {...props} />);
    return {
      wrapper: createWrapper(renderResult.container).findList()!,
      onSortingChange: defaultProps.onSortingChange,
    };
  };

  test('renders drag handles for each item', () => {
    const { wrapper } = renderSortableList();
    const items = wrapper.findItems();

    expect(items).toHaveLength(3);
    items.forEach(item => {
      expect(item.findDragHandle()).not.toBeNull();
    });
  });

  test('applies i18nStrings to drag handles', () => {
    const i18nStrings = {
      dragHandleAriaLabel: 'Drag handle',
      dragHandleAriaDescription:
        'Use space or enter to activate drag, arrow keys to move, space or enter to drop, escape to cancel',
    };

    const { wrapper } = renderSortableList({ i18nStrings });

    // The drag handle should have the aria-label from i18nStrings
    const dragHandle = wrapper.findItemByIndex(1)!.findDragHandle();
    expect(dragHandle).not.toBeNull();
    expect(dragHandle!.getElement()).toHaveAttribute(
      'aria-label',
      expect.stringContaining(i18nStrings.dragHandleAriaLabel)
    );
  });

  test('renders as ol by default when sortable', () => {
    const { wrapper } = renderSortableList();
    expect(wrapper.getElement().tagName).toBe('OL');
  });

  test('can override tag when sortable', () => {
    const { wrapper } = renderSortableList({ tagOverride: 'ul' });
    expect(wrapper.getElement().tagName).toBe('UL');
  });

  test('disables sorting with sortDisabled prop', () => {
    const { wrapper } = renderSortableList({ sortDisabled: true });

    const dragHandle = wrapper.findItemByIndex(1)!.findDragHandle();
    expect(dragHandle!.getElement()).toHaveAttribute('aria-disabled', 'true');
  });

  test('can find item by id', () => {
    const { wrapper } = renderSortableList();
    expect(wrapper.findItemById('item2')!.getElement()).toHaveTextContent('Item 2');
  });

  test('can move an item', async () => {
    const { wrapper } = renderSortableList();
    const dragHandle = wrapper.findItemByIndex(1)!.findDragHandle()!.getElement();
    pressKey(dragHandle, 'Space');
    await expectAnnouncement('Picked up item at position 1 of 3');
    pressKey(dragHandle, 'ArrowDown');
    await expectAnnouncement('Moving item to position 2 of 3');
    pressKey(dragHandle, 'Space');
    expect(wrapper.findItemByIndex(1)!.getElement()).toHaveTextContent('Item 2');
    expect(wrapper.findItemByIndex(2)!.getElement()).toHaveTextContent('Item 1');
    await expectAnnouncement('Item moved from position 1 to position 2 of 3');
  });

  test('cancels reordering with Escape when an ancestor stops the keydown from reaching the document', async () => {
    const { wrapper } = renderSortableList();
    // React 17+ listens at the root container and stops Escape there. React 16 listens at the document.
    wrapper.getElement().addEventListener('keydown', event => event.key === 'Escape' && event.stopPropagation());
    const dragHandle = wrapper.findItemByIndex(1)!.findDragHandle()!.getElement();
    pressKey(dragHandle, 'Space');
    await expectAnnouncement('Picked up item at position 1 of 3');
    pressKey(dragHandle, 'ArrowDown');
    await expectAnnouncement('Moving item to position 2 of 3');
    pressKey(dragHandle, 'Escape');
    await expectAnnouncement('Reordering canceled');
  });

  describe('when the list is unmounted during a keyboard drag', () => {
    function Page({ show }: { show: boolean }) {
      const [keys, setKeys] = React.useState<string[]>([]);
      return (
        <div onKeyDown={event => setKeys(previous => [...previous, event.key])}>
          <button data-testid="outside">outside</button>
          <output data-testid="keys">{keys.join(',')}</output>
          {show && (
            <List items={defaultItems} renderItem={item => ({ id: item.id, content: item.content })} sortable={true} />
          )}
        </div>
      );
    }

    // `unmountAfter`: the milliseconds that pass between starting the drag and unmounting the list.
    async function startDragAndUnmount(unmountAfter: number) {
      jest.useFakeTimers();
      const { rerender, getByTestId } = render(<Page show={true} />);
      const handle = createWrapper().findList()!.findItemByIndex(1)!.findDragHandle()!.getElement();
      pressKey(handle, 'Space');
      await act(async () => {
        await Promise.resolve();
      });
      act(() => void jest.advanceTimersByTime(unmountAfter));
      rerender(<Page show={false} />);
      act(() => void jest.advanceTimersByTime(10));
      return getByTestId;
    }

    afterEach(() => {
      jest.useRealTimers();
      jest.restoreAllMocks();
    });

    test.each([
      ['before the keyboard listeners are added', 0],
      ['after the keyboard listeners were added', 10],
    ])('does not swallow the Escape that follows, unmounted %s', async (_name, unmountAfter) => {
      // React 16 warns about the state update that cancels the drag in the unmounted drag and drop context.
      jest.spyOn(console, 'error').mockImplementation(() => {});
      const getByTestId = await startDragAndUnmount(unmountAfter);
      const documentListener = jest.fn();
      document.addEventListener('keydown', documentListener);

      const notDefaultPrevented = fireEvent.keyDown(getByTestId('outside'), { key: 'Escape', code: 'Escape' });
      document.removeEventListener('keydown', documentListener);

      expect(documentListener).toHaveBeenCalledTimes(1);
      expect(notDefaultPrevented).toBe(true);
      expect(getByTestId('keys')).toHaveTextContent('Escape');
    });
  });

  describe('when only the dragged item is removed during a keyboard drag', () => {
    const renderList = (items: Item[]) => (
      <TestI18nProvider messages={i18nMessages}>
        <List items={items} renderItem={item => ({ id: item.id, content: item.content })} sortable={true} />
      </TestI18nProvider>
    );

    // dnd-kit ignores a new drag while it still considers an earlier one active.
    test('cancels the drag when the item is removed before the keyboard listeners are added, so that the list can drag again', async () => {
      const { container, rerender } = render(renderList(defaultItems));
      const wrapper = createWrapper(container).findList()!;
      const liveRegion = () => createWrapper().find('[aria-live="assertive"]')!.getElement();
      pressKey(wrapper.findItemByIndex(2)!.findDragHandle()!.getElement(), 'Space');

      // Removed right away, so that the sensor's timeout has not run yet.
      rerender(renderList(defaultItems.filter(item => item.id !== 'item2')));
      await act(() => new Promise(resolve => setTimeout(resolve, 10)));

      pressKey(wrapper.findItemByIndex(1)!.findDragHandle()!.getElement(), 'Space');
      await waitFor(() => expect(liveRegion()).toHaveTextContent('Picked up item at position 1 of 2'));
    });
  });

  describe('keyboard drag with several moves', () => {
    test('keeps the dragged element in the document at every step and ends normally', async () => {
      const { wrapper, onSortingChange } = renderSortableList();
      const handle = wrapper.findItemByIndex(1)!.findDragHandle()!.getElement();
      const draggedItem = wrapper.findItemByIndex(1)!.getElement();
      const removedFromDocument: Node[] = [];
      const observer = new MutationObserver(records =>
        records.forEach(record => record.removedNodes.forEach(node => removedFromDocument.push(node)))
      );
      observer.observe(wrapper.getElement(), { childList: true, subtree: true });
      const nextTick = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));

      const press = async (key: string, announcement: string) => {
        pressKey(handle, key);
        await nextTick();
        await expectAnnouncement(announcement);
        expect(draggedItem.isConnected).toBe(true);
      };

      await press('Space', 'Picked up item at position 1 of 3');
      await press('ArrowDown', 'Moving item to position 2 of 3');
      await press('ArrowDown', 'Moving item to position 3 of 3');
      await press('ArrowUp', 'Moving item to position 2 of 3');
      expect(removedFromDocument).not.toContain(draggedItem);

      await press('Space', 'Item moved from position 1 to position 2 of 3');
      observer.disconnect();

      expect(onSortingChange).toHaveBeenCalledTimes(1);
      expect(wrapper.findItemByIndex(1)!.getElement()).toHaveTextContent('Item 2');
      expect(wrapper.findItemByIndex(2)!.getElement()).toHaveTextContent('Item 1');
    });
  });

  test('ignores other keys', async () => {
    const { wrapper } = renderSortableList();
    const dragHandle = wrapper.findItemByIndex(1)!.findDragHandle()!.getElement();
    pressKey(dragHandle, 'Space');
    await expectAnnouncement('Picked up item at position 1 of 3');
    pressKey(dragHandle, 'D');
    pressKey(dragHandle, 'Space');
    expect(wrapper.findItemByIndex(1)!.getElement()).toHaveTextContent('Item 1');
    expect(wrapper.findItemByIndex(2)!.getElement()).toHaveTextContent('Item 2');
  });

  test('can move an item with UAP buttons', async () => {
    const { wrapper } = renderSortableList();
    const dragHandle = wrapper.findItemByIndex(1)!.findDragHandle()!.getElement();
    const dragWrapper = new InternalDragHandleWrapper(document.body);
    expect(dragWrapper.findVisibleDirectionButtonBlockEnd()).toBeFalsy();

    dragHandle.click();
    expect(dragWrapper.findVisibleDirectionButtonBlockEnd()).toBeTruthy();
    await expectAnnouncement('Picked up item at position 1 of 3');

    dragWrapper.findVisibleDirectionButtonBlockEnd()!.click();
    await expectAnnouncement('Moving item to position 2 of 3');
    dragWrapper.findVisibleDirectionButtonBlockEnd()!.click();
    await expectAnnouncement('Moving item to position 3 of 3');
    dragWrapper.findVisibleDirectionButtonBlockStart()!.click();
    await expectAnnouncement('Moving item to position 2 of 3');

    pressKey(dragHandle, 'Enter');
    expect(wrapper.findItemByIndex(1)!.getElement()).toHaveTextContent('Item 2');
    expect(wrapper.findItemByIndex(2)!.getElement()).toHaveTextContent('Item 1');
    await expectAnnouncement('Item moved from position 1 to position 2 of 3');
  });

  describe('repeated keyboard drags', () => {
    const fiveItems: Item[] = [...defaultItems, { id: 'item4', content: 'Item 4' }, { id: 'item5', content: 'Item 5' }];

    const nextTick = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));

    async function keyboardDrag(handle: HTMLElement, direction: 'ArrowDown' | 'ArrowUp') {
      pressKey(handle, 'Space');
      await nextTick();
      pressKey(handle, direction);
      await nextTick();
      pressKey(handle, 'Space');
      await nextTick();
    }

    function renderWithTrackedHandle() {
      const { wrapper, onSortingChange } = renderSortableList({ items: fiveItems });
      const handle = wrapper.findItemById('item1')!.findDragHandle()!.getElement();
      const addListener = jest.spyOn(handle, 'addEventListener');
      const removeListener = jest.spyOn(handle, 'removeEventListener');
      const blurListeners = (spy: jest.SpyInstance) =>
        spy.mock.calls.filter(([type]) => type === 'blur').map(([, listener]) => listener);
      return {
        handle,
        onSortingChange,
        addedBlurListeners: () => blurListeners(addListener),
        removedBlurListeners: () => blurListeners(removeListener),
      };
    }

    test('removes the drag handle blur listener after each drop', async () => {
      const { handle, addedBlurListeners, removedBlurListeners } = renderWithTrackedHandle();
      handle.focus();

      await keyboardDrag(handle, 'ArrowDown');
      await keyboardDrag(handle, 'ArrowDown');
      await keyboardDrag(handle, 'ArrowUp');

      expect(addedBlurListeners()).toHaveLength(3);
      expect(removedBlurListeners()).toEqual(addedBlurListeners());
    });

    test('fires onSortingChange once per drop, including a later drag ended by blur', async () => {
      const { handle, onSortingChange } = renderWithTrackedHandle();
      handle.focus();

      await keyboardDrag(handle, 'ArrowDown');
      await keyboardDrag(handle, 'ArrowDown');
      expect(onSortingChange).toHaveBeenCalledTimes(2);
      onSortingChange.mockClear();

      pressKey(handle, 'Space');
      await nextTick();
      pressKey(handle, 'ArrowDown');
      await nextTick();
      fireEvent.blur(handle);
      await nextTick();

      expect(onSortingChange).toHaveBeenCalledTimes(1);
      expect(onSortingChange.mock.calls[0][0].detail.items.map((item: Item) => item.id)).toEqual([
        'item2',
        'item3',
        'item4',
        'item1',
        'item5',
      ]);
    });
  });

  test('non-primary pointer events do not activate UAP', () => {
    const { wrapper } = renderSortableList();
    const dragHandle = wrapper.findItemByIndex(1)!.findDragHandle()!;
    const dragWrapper = new InternalDragHandleWrapper(document.body);
    expect(dragWrapper.findVisibleDirectionButtonBlockEnd()).toBeFalsy();

    dragHandle.click({ button: 1 });
    expect(dragWrapper.findVisibleDirectionButtonBlockEnd()).toBeFalsy();
  });

  describe('auto-scroll', () => {
    const interact = (action: () => void) =>
      act(async () => {
        action();
        await new Promise(resolve => setTimeout(resolve, 0));
      });
    const canAutoScroll = (element: Element) => mockDndContextAutoScroll.current!.canScroll!(element);

    function renderInScrollContainers({ innerScrolls }: { innerScrolls: boolean }) {
      const { container } = render(
        <div data-testid="outer" style={{ overflowY: 'auto' }}>
          <div data-testid="inner" style={{ overflowY: 'auto' }}>
            <ControlledList
              items={defaultItems}
              renderItem={item => ({ id: item.id, content: item.content })}
              sortable={true}
            />
          </div>
        </div>
      );
      const outer = container.querySelector<HTMLElement>('[data-testid="outer"]')!;
      const inner = container.querySelector<HTMLElement>('[data-testid="inner"]')!;
      // jsdom has no layout, so make the containers overflow explicitly.
      const overflowing = innerScrolls ? [outer, inner] : [];
      for (const element of overflowing) {
        Object.defineProperty(element, 'scrollHeight', { configurable: true, value: 1000 });
        Object.defineProperty(element, 'clientHeight', { configurable: true, value: 100 });
      }
      const list = createWrapper(container).findList()!;
      const item = list.findItemById('item1')!.getElement();
      const handle = list.findItemById('item1')!.findDragHandle()!.getElement();
      return { outer, inner, item, handle };
    }

    test('checks the innermost scroll container first', () => {
      renderInScrollContainers({ innerScrolls: true });
      expect(mockDndContextAutoScroll.current!.order).toBe(TraversalOrder.ReversedTreeOrder);
    });

    test('only auto-scrolls the nearest scroll container and its descendants while dragging', async () => {
      const { outer, inner, item, handle } = renderInScrollContainers({ innerScrolls: true });

      await interact(() => pressKey(handle, 'Space'));

      expect(canAutoScroll(inner)).toBe(true);
      expect(canAutoScroll(item)).toBe(true);
      expect(canAutoScroll(outer)).toBe(false);
      expect(canAutoScroll(document.documentElement)).toBe(false);

      await interact(() => pressKey(handle, 'Space'));

      expect(canAutoScroll(outer)).toBe(true);
      expect(canAutoScroll(document.documentElement)).toBe(true);
    });

    test('limits auto-scroll to the nearest scroll container even when it does not overflow', async () => {
      const { outer, inner, item, handle } = renderInScrollContainers({ innerScrolls: false });

      await interact(() => pressKey(handle, 'Space'));

      expect(canAutoScroll(inner)).toBe(true);
      expect(canAutoScroll(item)).toBe(true);
      expect(canAutoScroll(outer)).toBe(false);
      expect(canAutoScroll(document.documentElement)).toBe(false);

      await interact(() => pressKey(handle, 'Escape'));

      expect(canAutoScroll(outer)).toBe(true);
    });

    test('scrolls only the nearest scroll container when moving an item with the keyboard', async () => {
      const { outer, handle } = renderInScrollContainers({ innerScrolls: false });
      Object.defineProperty(outer, 'scrollHeight', { configurable: true, value: 1000 });
      Object.defineProperty(outer, 'clientHeight', { configurable: true, value: 100 });
      outer.scrollTo = jest.fn();

      await interact(() => pressKey(handle, 'Space'));
      await interact(() => pressKey(handle, 'ArrowDown'));

      expect(outer.scrollTo).not.toHaveBeenCalled();
      await interact(() => pressKey(handle, 'Escape'));
    });

    test('ignores ancestors that only scroll horizontally', async () => {
      const { container } = render(
        <div data-testid="outer" style={{ overflowY: 'auto' }}>
          <div data-testid="inner" style={{ overflowX: 'auto', overflowY: 'hidden' }}>
            <ControlledList
              items={defaultItems}
              renderItem={item => ({ id: item.id, content: item.content })}
              sortable={true}
            />
          </div>
        </div>
      );
      const outer = container.querySelector<HTMLElement>('[data-testid="outer"]')!;
      const handle = createWrapper(container).findList()!.findItemById('item1')!.findDragHandle()!.getElement();

      await interact(() => pressKey(handle, 'Space'));

      expect(canAutoScroll(outer)).toBe(true);
      expect(canAutoScroll(document.documentElement)).toBe(false);

      await interact(() => pressKey(handle, 'Escape'));
    });

    test('keeps the document scroller eligible when the body overflow propagates to the viewport', async () => {
      const originalGetComputedStyle = window.getComputedStyle;
      // jsdom neither resolves the root's initial overflow: visible nor implements document.scrollingElement.
      window.getComputedStyle = ((element: Element, pseudoElt?: string | null) => {
        const result = originalGetComputedStyle(element, pseudoElt);
        if (element === document.documentElement) {
          result.overflowX = 'visible';
          result.overflowY = 'visible';
        }
        return result;
      }) as Window['getComputedStyle'];
      Object.defineProperty(document, 'scrollingElement', { configurable: true, get: () => document.documentElement });
      document.body.style.overflowY = 'auto';
      try {
        const { container } = render(
          <ControlledList
            items={defaultItems}
            renderItem={item => ({ id: item.id, content: item.content })}
            sortable={true}
          />
        );
        const handle = createWrapper(container).findList()!.findItemById('item1')!.findDragHandle()!.getElement();

        await interact(() => pressKey(handle, 'Space'));

        expect(canAutoScroll(document.documentElement)).toBe(true);
        expect(canAutoScroll(document.body)).toBe(true);

        await interact(() => pressKey(handle, 'Escape'));
      } finally {
        window.getComputedStyle = originalGetComputedStyle;
        delete (document as unknown as Record<string, unknown>).scrollingElement;
        document.body.style.overflowY = '';
      }
    });

    test('limits auto-scroll to the body when it is an independent scroller', async () => {
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflowY = 'auto';
      try {
        const { container } = render(
          <ControlledList
            items={defaultItems}
            renderItem={item => ({ id: item.id, content: item.content })}
            sortable={true}
          />
        );
        const handle = createWrapper(container).findList()!.findItemById('item1')!.findDragHandle()!.getElement();

        await interact(() => pressKey(handle, 'Space'));

        expect(canAutoScroll(document.body)).toBe(true);
        expect(canAutoScroll(document.documentElement)).toBe(false);

        await interact(() => pressKey(handle, 'Escape'));
      } finally {
        document.documentElement.style.overflow = '';
        document.body.style.overflowY = '';
      }
    });

    test('keeps every container eligible for auto-scroll when the list has no scroll container ancestor', async () => {
      const { container } = render(
        <div data-testid="plain">
          <ControlledList
            items={defaultItems}
            renderItem={item => ({ id: item.id, content: item.content })}
            sortable={true}
          />
        </div>
      );
      const plain = container.querySelector<HTMLElement>('[data-testid="plain"]')!;
      const handle = createWrapper(container).findList()!.findItemById('item1')!.findDragHandle()!.getElement();

      await interact(() => pressKey(handle, 'Space'));

      expect(canAutoScroll(plain)).toBe(true);
      expect(canAutoScroll(document.documentElement)).toBe(true);

      await interact(() => pressKey(handle, 'Escape'));
    });

    test('limits auto-scroll when the drag starts on the drag handle icon and stops limiting it on cancel', async () => {
      const { outer, inner, handle } = renderInScrollContainers({ innerScrolls: true });
      const icon = handle.querySelector('svg')!;
      expect(icon).not.toBeNull();

      await interact(() => fireEvent.click(icon));

      expect(canAutoScroll(inner)).toBe(true);
      expect(canAutoScroll(outer)).toBe(false);

      await interact(() => pressKey(handle, 'Escape'));

      expect(canAutoScroll(outer)).toBe(true);
    });
  });
});
