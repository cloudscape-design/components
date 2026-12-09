// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useRef, useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { calculatePosition } from '../../../lib/components/dropdown/dropdown-fit-handler';
import Dropdown from '../../../lib/components/dropdown/internal';
import customCssProps from '../../../lib/components/internal/generated/custom-css-properties';
import { useMobile } from '../../../lib/components/internal/hooks/use-mobile';
import DropdownWrapper from '../../../lib/components/test-utils/dom/internal/dropdown';
import { createScrollModel } from '../../__tests__/scroll-model';

import styles from '../../../lib/components/dropdown/styles.selectors.js';

const outsideId = 'outside';

function renderDropdown(dropdown: React.ReactNode): [DropdownWrapper, HTMLElement] {
  const renderResult = render(
    <div>
      <button data-testid={outsideId} />
      {dropdown}
    </div>
  );
  const outsideElement = renderResult.getByTestId(outsideId);
  const dropdownElement = renderResult.container.querySelector<HTMLElement>(`.${DropdownWrapper.rootSelector}`)!;
  return [new DropdownWrapper(dropdownElement), outsideElement];
}

jest.mock('../../../lib/components/dropdown/dropdown-fit-handler', () => {
  const originalModule = jest.requireActual('../../../lib/components/dropdown/dropdown-fit-handler');
  return {
    ...originalModule,
    calculatePosition: jest.fn(originalModule.calculatePosition),
  };
});

jest.mock('../../../lib/components/internal/hooks/use-mobile', () => ({
  useMobile: jest.fn(() => false),
}));

describe('Dropdown Component', () => {
  describe('Properties', () => {
    test('closed by default', () => {
      const [wrapper] = renderDropdown(<Dropdown trigger={<button />} content={<div id="content" />} />);
      expect(wrapper.findOpenDropdown()).not.toBeTruthy();
    });
    test('opens with the prop', () => {
      const [wrapper] = renderDropdown(<Dropdown trigger={<button />} open={true} />);
      expect(wrapper.findOpenDropdown()).toBeTruthy();
    });
    test('renders the trigger', () => {
      const id = 'trigger';
      const [wrapper] = renderDropdown(<Dropdown trigger={<button id={id} />} />);
      expect(wrapper.find(`#${id}`)).toBeTruthy();
    });
  });
  describe('"OutsideClick" Event', () => {
    test('fires event on outside click', async () => {
      const handleOutsideClick = jest.fn();
      const [, outsideElement] = renderDropdown(
        <Dropdown trigger={<button />} onOutsideClick={handleOutsideClick} open={true} />
      );
      await runPendingEvents();

      act(() => outsideElement.click());
      expect(handleOutsideClick).toHaveBeenCalled();
    });

    test('does not fire event when clicking the trigger element', async () => {
      const handleOutsideClick = jest.fn();
      renderDropdown(
        <Dropdown
          trigger={<button data-testid="trigger">Trigger</button>}
          onOutsideClick={handleOutsideClick}
          open={true}
        />
      );
      await runPendingEvents();

      act(() => screen.getByTestId('trigger').click());
      expect(handleOutsideClick).not.toHaveBeenCalled();
    });

    test('fires event when clicking the trigger wrapper div', async () => {
      const handleOutsideClick = jest.fn();
      const [wrapper] = renderDropdown(
        <Dropdown trigger={<button>Trigger</button>} onOutsideClick={handleOutsideClick} open={true} />
      );
      await runPendingEvents();

      act(() => wrapper.findTrigger().getElement().click());
      expect(handleOutsideClick).toHaveBeenCalled();
    });

    test('does not fire event when a portaled element inside dropdown is clicked', async () => {
      const handleOutsideClick = jest.fn();
      renderDropdown(
        <Dropdown
          trigger={<button />}
          onOutsideClick={handleOutsideClick}
          open={true}
          content={
            <Dropdown
              trigger={<button />}
              open={true}
              expandToViewport={true}
              content={<button data-testid="inside">inside</button>}
            />
          }
        />
      );
      await runPendingEvents();

      act(() => screen.getByTestId('inside').click());
      expect(handleOutsideClick).not.toHaveBeenCalled();
    });

    test('does not fire event when a self-destructible element inside dropdown was clicked', async () => {
      function SelfDestructible() {
        const [visible, setVisible] = useState(true);
        return visible ? (
          <button data-testid="dismiss" onClick={() => setVisible(false)}>
            Dismiss
          </button>
        ) : (
          <span data-testid="after-dismiss">Gone!</span>
        );
      }
      const handleOutsideClick = jest.fn();
      const [wrapper] = renderDropdown(
        <Dropdown trigger={<button />} onOutsideClick={handleOutsideClick} open={true} content={<SelfDestructible />} />
      );
      await runPendingEvents();

      // NB: this should NOT be wrapped into act or React re-render will happen too late to reproduce the issue
      wrapper.find('[data-testid="dismiss"]')!.click();

      expect(handleOutsideClick).not.toHaveBeenCalled();
      expect(screen.getByTestId('after-dismiss')).toBeTruthy();
    });

    test('does not fire event when a pointer gesture starts inside the dropdown but is released outside', async () => {
      const handleOutsideClick = jest.fn();
      const [, outsideElement] = renderDropdown(
        <Dropdown
          trigger={<button />}
          onOutsideClick={handleOutsideClick}
          open={true}
          content={<button data-testid="inside-content">item</button>}
        />
      );
      await runPendingEvents();

      // Gesture begins on an element inside the dropdown (e.g. a drag handle)...
      fireEvent.mouseDown(screen.getByTestId('inside-content'));
      // ...and the resulting click resolves outside the dropdown because the pointer moved past its edge.
      act(() => outsideElement.click());

      expect(handleOutsideClick).not.toHaveBeenCalled();
    });

    test('still fires event when the pointer gesture starts outside the dropdown', async () => {
      const handleOutsideClick = jest.fn();
      const [, outsideElement] = renderDropdown(
        <Dropdown
          trigger={<button />}
          onOutsideClick={handleOutsideClick}
          open={true}
          content={<button data-testid="inside-content">item</button>}
        />
      );
      await runPendingEvents();

      fireEvent.mouseDown(outsideElement);
      act(() => outsideElement.click());

      expect(handleOutsideClick).toHaveBeenCalled();
    });
  });

  describe('dropdown focus events', () => {
    test('fires focus and blur events when focus transitions from and to an outside element', async () => {
      const handleFocus = jest.fn();
      const handleBlur = jest.fn();
      const [, outsideElement] = renderDropdown(
        <Dropdown trigger={<button data-testid="trigger" />} onFocus={handleFocus} onBlur={handleBlur} open={true} />
      );
      await runPendingEvents();

      screen.getByTestId('trigger').focus();
      expect(handleFocus).toHaveBeenCalled();
      outsideElement.focus();
      expect(handleBlur).toHaveBeenCalled();
    });

    test('does not fire focus and event when focus transitions from and to a element in the dropdown, even if portaled', async () => {
      const handleFocus = jest.fn();
      const handleBlur = jest.fn();
      renderDropdown(
        <Dropdown
          trigger={<button data-testid="trigger" />}
          onFocus={handleFocus}
          onBlur={handleBlur}
          open={true}
          content={
            <Dropdown
              trigger={<button />}
              open={true}
              expandToViewport={true}
              content={<button data-testid="inside">inside</button>}
            />
          }
        />
      );
      await runPendingEvents();

      screen.getByTestId('trigger').focus();
      // handleFocus has been called once by the previous line to set up the test, so we clear it.
      handleFocus.mockClear();
      screen.getByTestId('inside').focus();
      screen.getByTestId('trigger').focus();
      expect(handleFocus).not.toHaveBeenCalled();
      expect(handleBlur).not.toHaveBeenCalled();
    });
  });

  describe('dropdown content focus events (onFocusEnter/onFocusLeave)', () => {
    test('fires onFocusEnter only when focus enters dropdown content from outside', async () => {
      const handleFocusEnter = jest.fn();
      const [, outsideElement] = renderDropdown(
        <Dropdown
          trigger={<button data-testid="trigger" />}
          onFocusEnter={handleFocusEnter}
          open={true}
          content={
            <>
              <button data-testid="button1">Button 1</button>
              <button data-testid="button2">Button 2</button>
            </>
          }
        />
      );
      await runPendingEvents();

      // Focus on first button in dropdown content - onFocusEnter fires
      screen.getByTestId('button1').focus();
      expect(handleFocusEnter).toHaveBeenCalledTimes(1);

      // Focus on second button in dropdown content - onFocusEnter should NOT fire (focus already inside)
      screen.getByTestId('button2').focus();
      expect(handleFocusEnter).toHaveBeenCalledTimes(1);

      // Focus outside
      outsideElement.focus();
      expect(handleFocusEnter).toHaveBeenCalledTimes(1);

      // Focus back into dropdown - onFocusEnter fires again
      screen.getByTestId('button1').focus();
      expect(handleFocusEnter).toHaveBeenCalledTimes(2);
    });

    test('fires onFocusLeave when focus leaves dropdown content entirely', async () => {
      const handleFocusLeave = jest.fn();
      const [, outsideElement] = renderDropdown(
        <Dropdown
          trigger={<button data-testid="trigger" />}
          onFocusLeave={handleFocusLeave}
          open={true}
          content={
            <>
              <button data-testid="button1">Button 1</button>
              <button data-testid="button2">Button 2</button>
            </>
          }
        />
      );
      await runPendingEvents();

      // Focus on first button in dropdown content
      screen.getByTestId('button1').focus();
      expect(handleFocusLeave).not.toHaveBeenCalled();

      // Move focus between elements in dropdown - onFocusLeave should not fire
      screen.getByTestId('button2').focus();
      expect(handleFocusLeave).not.toHaveBeenCalled();

      // Focus outside dropdown content - onFocusLeave should fire
      outsideElement.focus();
      expect(handleFocusLeave).toHaveBeenCalledTimes(1);
    });

    test('fires onFocusLeave when focus moves from dropdown content to trigger', async () => {
      const handleFocusLeave = jest.fn();
      renderDropdown(
        <Dropdown
          trigger={<button data-testid="trigger" />}
          onFocusLeave={handleFocusLeave}
          open={true}
          content={<button data-testid="button1">Button 1</button>}
        />
      );
      await runPendingEvents();

      // Focus on button in dropdown content
      screen.getByTestId('button1').focus();
      expect(handleFocusLeave).not.toHaveBeenCalled();

      // Move focus to trigger - onFocusLeave SHOULD fire because trigger is outside dropdown content
      screen.getByTestId('trigger').focus();
      expect(handleFocusLeave).toHaveBeenCalledTimes(1);
    });

    test('onFocusEnter fires only once when entering dropdown, not for internal focus changes', async () => {
      const handleFocusEnter = jest.fn();
      const handleFocusLeave = jest.fn();
      const [, outsideElement] = renderDropdown(
        <Dropdown
          trigger={<button data-testid="trigger" />}
          onFocusEnter={handleFocusEnter}
          onFocusLeave={handleFocusLeave}
          open={true}
          content={
            <div>
              <input data-testid="input" />
              <a href="#" data-testid="link">
                Link
              </a>
            </div>
          }
        />
      );
      await runPendingEvents();

      // Focus on input - onFocusEnter fires
      screen.getByTestId('input').focus();
      expect(handleFocusEnter).toHaveBeenCalledTimes(1);
      expect(handleFocusLeave).not.toHaveBeenCalled();

      // Move to link - onFocusEnter should NOT fire again (already inside), onFocusLeave does not fire
      screen.getByTestId('link').focus();
      expect(handleFocusEnter).toHaveBeenCalledTimes(1);
      expect(handleFocusLeave).not.toHaveBeenCalled();

      // Move outside - onFocusLeave fires
      outsideElement.focus();
      expect(handleFocusEnter).toHaveBeenCalledTimes(1);
      expect(handleFocusLeave).toHaveBeenCalledTimes(1);
    });

    test('works correctly with expandToViewport (portaled content)', async () => {
      const handleFocusEnter = jest.fn();
      const handleFocusLeave = jest.fn();
      const [, outsideElement] = renderDropdown(
        <Dropdown
          trigger={<button data-testid="trigger" />}
          onFocusEnter={handleFocusEnter}
          onFocusLeave={handleFocusLeave}
          open={true}
          expandToViewport={true}
          content={<button data-testid="inside">inside</button>}
        />
      );
      await runPendingEvents();

      // Focus on portaled content - onFocusEnter fires
      screen.getByTestId('inside').focus();
      expect(handleFocusEnter).toHaveBeenCalledTimes(1);
      expect(handleFocusLeave).not.toHaveBeenCalled();

      // Move focus outside - onFocusLeave fires
      outsideElement.focus();
      expect(handleFocusEnter).toHaveBeenCalledTimes(1);
      expect(handleFocusLeave).toHaveBeenCalledTimes(1);
    });

    test('onFocusEnter does not fire when trigger gains focus', async () => {
      const handleFocusEnter = jest.fn();
      renderDropdown(
        <Dropdown
          trigger={<button data-testid="trigger" />}
          onFocusEnter={handleFocusEnter}
          open={true}
          content={<button data-testid="button1">Button 1</button>}
        />
      );
      await runPendingEvents();

      // Focus on trigger - onFocusEnter should not fire (trigger is not part of dropdown content)
      screen.getByTestId('trigger').focus();
      expect(handleFocusEnter).not.toHaveBeenCalled();

      // Focus on dropdown content - onFocusEnter should fire
      screen.getByTestId('button1').focus();
      expect(handleFocusEnter).toHaveBeenCalledTimes(1);
    });
  });

  describe('Escape key event', () => {
    test('fires onEscape when Escape key is pressed while dropdown is open', async () => {
      const handleEscape = jest.fn();
      renderDropdown(<Dropdown trigger={<button data-testid="trigger" />} onEscape={handleEscape} open={true} />);
      await runPendingEvents();

      fireEvent.keyDown(window, { key: 'Escape' });
      expect(handleEscape).toHaveBeenCalledTimes(1);
    });

    test('does not fire onEscape when dropdown is closed', async () => {
      const handleEscape = jest.fn();
      renderDropdown(<Dropdown trigger={<button data-testid="trigger" />} onEscape={handleEscape} open={false} />);
      await runPendingEvents();

      fireEvent.keyDown(window, { key: 'Escape' });
      expect(handleEscape).not.toHaveBeenCalled();
    });

    test('stops propagation to prevent parent handlers from catching the event', async () => {
      const handleEscape = jest.fn();
      const parentHandler = jest.fn();

      render(
        <div onKeyDown={parentHandler}>
          <button data-testid={outsideId} />
          <Dropdown trigger={<button data-testid="trigger" />} onEscape={handleEscape} open={true} />
        </div>
      );
      await runPendingEvents();

      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      const stopPropagationSpy = jest.spyOn(event, 'stopPropagation');

      window.dispatchEvent(event);

      expect(handleEscape).toHaveBeenCalledTimes(1);
      expect(stopPropagationSpy).toHaveBeenCalled();
    });

    test('works with expandToViewport (portaled content)', async () => {
      const handleEscape = jest.fn();
      renderDropdown(
        <Dropdown
          trigger={<button data-testid="trigger" />}
          onEscape={handleEscape}
          open={true}
          expandToViewport={true}
          content={<button data-testid="inside">inside</button>}
        />
      );
      await runPendingEvents();

      fireEvent.keyDown(window, { key: 'Escape' });
      expect(handleEscape).toHaveBeenCalledTimes(1);
    });
  });

  describe('dropdown recalculate position on scroll', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });
    afterAll(() => {
      jest.useRealTimers();
    });
    test('dropdown position is calculated on window scroll when dropdown is open', () => {
      render(<Dropdown trigger={<button />} open={true} />);
      (calculatePosition as jest.Mock).mockClear();
      fireEvent.scroll(window, { target: { scrollY: 100 } });
      expect(calculatePosition).toHaveBeenCalledTimes(1);
    });
    test('dropdown position is not calculated when dropdown not open', () => {
      render(<Dropdown trigger={<button />} open={false} />);
      (calculatePosition as jest.Mock).mockClear();
      fireEvent.scroll(window, { target: { scrollY: 100 } });
      expect(calculatePosition).toHaveBeenCalledTimes(0);
    });
    test('dropdown position is not calculated when dropdown closes', () => {
      const renderResult = render(<Dropdown trigger={<button />} open={true} />);
      renderResult.rerender(<Dropdown trigger={<button />} open={false} />);
      (calculatePosition as jest.Mock).mockClear();
      fireEvent.scroll(window, { target: { scrollY: 100 } });
      expect(calculatePosition).toHaveBeenCalledTimes(0);
    });
    test('dropdown handler is not calculated on window scroll after timeout when dropdown is open', () => {
      render(<Dropdown trigger={<button />} open={true} />);
      jest.runAllTimers();
      (calculatePosition as jest.Mock).mockClear();
      fireEvent.scroll(window, { target: { scrollY: 100 } });
      expect(calculatePosition).toHaveBeenCalledTimes(0);
    });
  });

  describe('keeping the side when the content key changes', () => {
    const KEEP_DROP_BLOCK_START_ARG = 12;
    const upwards = [
      {
        blockSize: '100px',
        inlineSize: '100px',
        insetInlineStart: 'auto',
        dropBlockStart: true,
        dropInlineStart: false,
      },
      {
        blockSize: 10,
        inlineSize: 10,
        insetBlockStart: 500,
        insetBlockEnd: 510,
        insetInlineStart: 0,
        insetInlineEnd: 10,
      },
    ];
    const lastKeepArg = () => {
      const calls = (calculatePosition as jest.Mock).mock.calls;
      return calls[calls.length - 1][KEEP_DROP_BLOCK_START_ARG];
    };
    // The class a dropdown above its trigger has. Positions come from the real code, apart from the first one of each
    // test, which is replaced to open the dropdown above its trigger because jsdom has no geometry to do so.
    const isAboveTrigger = () => !!document.querySelector(`.${styles['dropdown-drop-up']}`);
    const renderOpened = (props: { expandToViewport: boolean; preserve: boolean }) => {
      (calculatePosition as jest.Mock).mockClear();
      (calculatePosition as jest.Mock).mockImplementationOnce(() => upwards);
      const element = (key: string, extra: { minWidth?: 'trigger'; maxWidth?: 'trigger'; interior?: boolean } = {}) => (
        <Dropdown
          trigger={<button />}
          open={true}
          contentKey={key}
          expandToViewport={props.expandToViewport}
          __preserveSideOnContentKeyChange={props.preserve}
          {...extra}
        />
      );
      const { rerender } = render(element('a'));
      expect(lastKeepArg()).toBeUndefined();
      return { rerender, element };
    };

    test.each([false, true])('keeps the side after a content key change when opted in, expandToViewport=%s', etv => {
      const { rerender, element } = renderOpened({ expandToViewport: etv, preserve: true });
      rerender(element('b'));
      expect(isAboveTrigger()).toBe(true);
      expect(lastKeepArg()).toBe(true);
    });

    test('does not keep the side of an earlier opening when the dropdown is opened again', () => {
      const { rerender } = renderOpened({ expandToViewport: false, preserve: true });
      const element = (open: boolean) => (
        <Dropdown trigger={<button />} open={open} contentKey="b" __preserveSideOnContentKeyChange={true} />
      );
      rerender(element(false));
      rerender(element(true));
      expect(isAboveTrigger()).toBe(false);
      expect(lastKeepArg()).toBeUndefined();
    });

    test.each([false, true])('does not keep the side by default, expandToViewport=%s', etv => {
      const { rerender, element } = renderOpened({ expandToViewport: etv, preserve: false });
      rerender(element('b'));
      expect(isAboveTrigger()).toBe(false);
      expect(lastKeepArg()).toBeUndefined();
    });

    test.each([false, true])(
      'does not keep the side when expandToViewport changes together with the content key, from %s',
      from => {
        const { rerender } = renderOpened({ expandToViewport: from, preserve: true });
        rerender(
          <Dropdown
            trigger={<button />}
            open={true}
            contentKey="b"
            expandToViewport={!from}
            __preserveSideOnContentKeyChange={true}
          />
        );
        expect(isAboveTrigger()).toBe(false);
        expect(lastKeepArg()).toBeUndefined();
      }
    );

    describe('does not keep the side when a sizing input changes, with or without a content key change', () => {
      afterEach(() => (useMobile as jest.Mock).mockReturnValue(false));
      test.each([false, true])('matchTriggerWidth, content key change=%s', changesKey => {
        const { rerender, element } = renderOpened({ expandToViewport: false, preserve: true });
        const calls = (calculatePosition as jest.Mock).mock.calls.length;
        rerender(element(changesKey ? 'b' : 'a', { minWidth: 'trigger', maxWidth: 'trigger' }));
        expect((calculatePosition as jest.Mock).mock.calls.length).toBeGreaterThan(calls);
        expect(isAboveTrigger()).toBe(false);
        expect(lastKeepArg()).toBeUndefined();
      });
      test.each([false, true])('interior, content key change=%s', changesKey => {
        const { rerender, element } = renderOpened({ expandToViewport: false, preserve: true });
        const calls = (calculatePosition as jest.Mock).mock.calls.length;
        rerender(element(changesKey ? 'b' : 'a', { interior: true }));
        expect((calculatePosition as jest.Mock).mock.calls.length).toBeGreaterThan(calls);
        // An interior dropdown has no drop-up class. One below its trigger is positioned from its top edge.
        expect(document.querySelector<HTMLElement>(`.${styles.dropdown}`)!.style.insetBlockStart).not.toBe('');
        expect(lastKeepArg()).toBeUndefined();
      });
      test.each([false, true])('mobile breakpoint, content key change=%s', changesKey => {
        const { rerender, element } = renderOpened({ expandToViewport: false, preserve: true });
        const calls = (calculatePosition as jest.Mock).mock.calls.length;
        (useMobile as jest.Mock).mockReturnValue(true);
        rerender(element(changesKey ? 'b' : 'a'));
        expect((calculatePosition as jest.Mock).mock.calls.length).toBeGreaterThan(calls);
        expect(isAboveTrigger()).toBe(false);
        expect(lastKeepArg()).toBeUndefined();
      });
    });

    test('lets a window scroll after a content key change choose the side again', () => {
      const { rerender, element } = renderOpened({ expandToViewport: false, preserve: true });
      rerender(element('b'));
      expect(isAboveTrigger()).toBe(true);
      expect(lastKeepArg()).toBe(true);
      fireEvent.scroll(window);
      expect(isAboveTrigger()).toBe(false);
      expect(lastKeepArg()).toBeUndefined();
    });
  });

  describe('keeping the scroll offset of a list when an item is added while the dropdown is open', () => {
    // Wrapped items are three lines high. While the dropdown is measured, every item is forced onto a single line.
    const LINE = 20;
    const WRAPPED_LINES = 3;
    const LIST_HEIGHT = 200;
    const SCROLLED = 1500;
    const ITEMS = 40;
    const actualCalculatePosition = jest.requireActual(
      '../../../lib/components/dropdown/dropdown-fit-handler'
    ).calculatePosition;
    let scroll: ReturnType<typeof createScrollModel>;

    beforeEach(() => {
      scroll = createScrollModel();
      // Measuring the dropdown makes a browser lay out its content, which clamps the offsets of lists that shrank.
      (calculatePosition as jest.Mock).mockImplementation((...args) => {
        scroll.layout();
        return actualCalculatePosition(...args);
      });
    });
    afterEach(() => {
      scroll.restore();
      (calculatePosition as jest.Mock).mockImplementation(actualCalculatePosition);
    });

    const dropdown = (itemCount: number, props: { expandToViewport: boolean; preserve: boolean }) => (
      <Dropdown
        trigger={<button />}
        open={true}
        expandToViewport={props.expandToViewport}
        __preserveSideOnContentKeyChange={props.preserve}
        contentKey={`${itemCount} items`}
        content={
          <ul data-testid="list">
            {Array.from({ length: itemCount }, (_, index) => (
              <li key={index}>Item {index}</li>
            ))}
          </ul>
        }
      />
    );

    const renderScrolledList = (props: { expandToViewport: boolean; preserve: boolean }, scrolledTo = SCROLLED) => {
      const { rerender } = render(dropdown(ITEMS, props));
      const list = screen.getByTestId('list');
      const singleLine = () => !!list.closest(`.${styles.nowrap}`);
      scroll.makeScrollable(list, 'list', {
        clientHeight: LIST_HEIGHT,
        scrollHeight: () => list.children.length * LINE * (singleLine() ? 1 : WRAPPED_LINES),
      });
      if (scrolledTo > 0) {
        // Only the wrapped list is long enough to scroll that far: forced onto single lines it cannot be scrolled as far.
        expect(ITEMS * LINE - LIST_HEIGHT).toBeLessThan(scrolledTo);
        list.scrollTop = scrolledTo;
        expect(list.scrollTop).toBe(scrolledTo);
      }
      scroll.clearWrites();
      return { list, addItem: () => rerender(dropdown(ITEMS + 1, props)) };
    };

    test.each([false, true])(
      'a scrolled list of wrapped items stays at its offset when an item is added, expandToViewport=%s',
      expandToViewport => {
        const { list, addItem } = renderScrolledList({ expandToViewport, preserve: true });
        addItem();
        expect(list.children.length).toBe(ITEMS + 1);
        expect(list.scrollTop).toBe(SCROLLED);
      }
    );

    test('only the scrolled list is scrolled again when an item is added', () => {
      const { addItem } = renderScrolledList({ expandToViewport: false, preserve: true });
      addItem();
      expect(scroll.writes()).toEqual([`list=${SCROLLED}`]);
    });

    test('nothing is scrolled when an item is added to a list that was not scrolled', () => {
      const { addItem } = renderScrolledList({ expandToViewport: false, preserve: true }, 0);
      addItem();
      expect(scroll.writes()).toEqual([]);
    });

    test('nothing is scrolled again when the dropdown does not ask to keep the offset', () => {
      const { addItem } = renderScrolledList({ expandToViewport: false, preserve: false });
      addItem();
      expect(scroll.writes()).toEqual([]);
    });
  });

  describe('width CSS variables', () => {
    test('applies numeric minWidth value as pixels', () => {
      const [wrapper] = renderDropdown(<Dropdown trigger={<button />} open={true} minWidth={300} />);
      const dropdown = wrapper.findOpenDropdown()!.getElement();
      expect(dropdown.style.getPropertyValue(customCssProps.dropdownDefaultMinWidth)).toBe('300px');
    });

    test('applies numeric maxWidth value as pixels', () => {
      const [wrapper] = renderDropdown(<Dropdown trigger={<button />} open={true} maxWidth={250} />);
      const dropdown = wrapper.findOpenDropdown()!.getElement();
      expect(dropdown.style.getPropertyValue(customCssProps.dropdownDefaultMaxWidth)).toBe('250px');
    });
  });

  describe('external triggerRef', () => {
    function ExternalTriggerDropdown({ open = true }: { open?: boolean }) {
      const triggerRef = useRef<HTMLButtonElement>(null);
      return (
        <div>
          <button ref={triggerRef} data-testid="external-trigger" id="ext-trigger-id">
            External trigger
          </button>
          <Dropdown
            trigger={<span data-testid="internal-trigger">Should not render</span>}
            triggerRef={triggerRef as React.RefObject<HTMLElement>}
            open={open}
            content={<div data-testid="dropdown-content">Content</div>}
          />
        </div>
      );
    }

    test('does not render the trigger slot when triggerRef is provided', () => {
      render(<ExternalTriggerDropdown />);
      expect(screen.queryByTestId('internal-trigger')).toBeNull();
      expect(screen.getByTestId('external-trigger')).toBeTruthy();
    });

    test('renders dropdown content when open with external trigger', () => {
      render(<ExternalTriggerDropdown open={true} />);
      expect(screen.getByTestId('dropdown-content')).toBeTruthy();
    });

    test('does not show dropdown content when closed with external trigger', () => {
      const { container } = render(<ExternalTriggerDropdown open={false} />);
      const dropdownElement = container.querySelector<HTMLElement>(`.${DropdownWrapper.rootSelector}`);
      const wrapper = dropdownElement ? new DropdownWrapper(dropdownElement) : null;
      expect(wrapper?.findOpenDropdown()).toBeFalsy();
    });

    test('fires onOutsideClick when clicking outside with external trigger', async () => {
      const handleOutsideClick = jest.fn();
      function TestComponent() {
        const triggerRef = useRef<HTMLButtonElement>(null);
        return (
          <div>
            <button data-testid={outsideId} />
            <button ref={triggerRef}>Trigger</button>
            <Dropdown
              trigger={null}
              triggerRef={triggerRef as React.RefObject<HTMLElement>}
              open={true}
              onOutsideClick={handleOutsideClick}
              content={<div>Content</div>}
            />
          </div>
        );
      }
      render(<TestComponent />);
      await runPendingEvents();

      act(() => screen.getByTestId(outsideId).click());
      expect(handleOutsideClick).toHaveBeenCalled();
    });

    test('does not fire onOutsideClick when clicking the external trigger itself', async () => {
      const handleOutsideClick = jest.fn();
      function TestComponent() {
        const triggerRef = useRef<HTMLButtonElement>(null);
        return (
          <div>
            <button data-testid={outsideId} />
            <button ref={triggerRef} data-testid="external-trigger">
              Trigger
            </button>
            <Dropdown
              trigger={null}
              triggerRef={triggerRef as React.RefObject<HTMLElement>}
              open={true}
              onOutsideClick={handleOutsideClick}
              content={<div>Content</div>}
            />
          </div>
        );
      }
      render(<TestComponent />);
      await runPendingEvents();

      act(() => screen.getByTestId('external-trigger').click());
      expect(handleOutsideClick).not.toHaveBeenCalled();
    });

    test('does not fire onOutsideClick when clicking a child of the external trigger', async () => {
      const handleOutsideClick = jest.fn();
      function TestComponent() {
        const triggerRef = useRef<HTMLDivElement>(null);
        return (
          <div>
            <button data-testid={outsideId} />
            <div ref={triggerRef}>
              <button data-testid="trigger-child">Child</button>
            </div>
            <Dropdown
              trigger={null}
              triggerRef={triggerRef as React.RefObject<HTMLElement>}
              open={true}
              onOutsideClick={handleOutsideClick}
              content={<div>Content</div>}
            />
          </div>
        );
      }
      render(<TestComponent />);
      await runPendingEvents();

      act(() => screen.getByTestId('trigger-child').click());
      expect(handleOutsideClick).not.toHaveBeenCalled();
    });
  });
});

/**
 * This function causes a zero-time delay in order
 * to allow events that are queued in the event loop
 * (such as setTimeout calls in components) to run.
 */
async function runPendingEvents() {
  await act(() => new Promise(r => setTimeout(r, 0)));
}
