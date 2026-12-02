// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useRef, useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { calculatePosition } from '../../../lib/components/dropdown/dropdown-fit-handler';
import Dropdown from '../../../lib/components/dropdown/internal';
import customCssProps from '../../../lib/components/internal/generated/custom-css-properties';
import DropdownWrapper from '../../../lib/components/test-utils/dom/internal/dropdown';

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

async function flushContentChanges() {
  await act(async () => {
    await Promise.resolve();
    jest.runOnlyPendingTimers();
  });
}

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

  describe('dropdown recalculates its width when its content changes', () => {
    const originalCalculatePosition = jest.requireActual(
      '../../../lib/components/dropdown/dropdown-fit-handler'
    ).calculatePosition;

    function mockCalculatedInlineSize(inlineSize: string, inlineSizeLimit = Number.MAX_VALUE) {
      (calculatePosition as jest.Mock).mockImplementation((...args: unknown[]) => {
        const [position, triggerBox] = originalCalculatePosition(...args);
        return [{ ...position, inlineSize }, triggerBox, inlineSizeLimit];
      });
    }

    function ContentDropdown({ items }: { items: string[] }) {
      return (
        <Dropdown
          trigger={<button />}
          open={true}
          content={
            <ul>
              {items.map(item => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          }
        />
      );
    }

    function MaxWidthDropdown({ items, maxWidth = 465 }: { items: string[]; maxWidth?: number }) {
      return (
        <Dropdown
          trigger={<button />}
          open={true}
          maxWidth={maxWidth}
          content={
            <ul>
              {items.map(item => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          }
        />
      );
    }

    function getOpenDropdown(container: HTMLElement) {
      const root = container.querySelector<HTMLElement>(`.${DropdownWrapper.rootSelector}`)!;
      return new DropdownWrapper(root).findOpenDropdown()!.getElement();
    }

    // jsdom has no layout, so the real calculation reports no space on any side; tests set the limit explicitly.
    function mockUnlimitedSideSpace() {
      (calculatePosition as jest.Mock).mockImplementation((...args: unknown[]) => {
        const [position, triggerBox] = originalCalculatePosition(...args);
        return [position, triggerBox, Number.MAX_VALUE];
      });
    }

    beforeEach(() => {
      jest.useFakeTimers();
      mockUnlimitedSideSpace();
    });
    afterEach(() => {
      jest.useRealTimers();
      (calculatePosition as jest.Mock).mockImplementation(originalCalculatePosition);
    });

    test('widens an open dropdown when its content changes and needs more room', async () => {
      mockCalculatedInlineSize('300px');
      const { container, rerender } = render(<ContentDropdown items={['short']} />);
      expect(getOpenDropdown(container).style.inlineSize).toBe('300px');

      mockCalculatedInlineSize('465px');
      rerender(<ContentDropdown items={['short', 'a much longer item']} />);
      await flushContentChanges();
      expect(getOpenDropdown(container).style.inlineSize).toBe('465px');
    });

    test('does not shrink an open dropdown when its content gets shorter', async () => {
      mockCalculatedInlineSize('465px');
      const { container, rerender } = render(<ContentDropdown items={['a much longer item']} />);

      mockCalculatedInlineSize('300px');
      (calculatePosition as jest.Mock).mockClear();
      rerender(<ContentDropdown items={['short']} />);
      await flushContentChanges();
      expect(calculatePosition).toHaveBeenCalledTimes(1);
      expect(getOpenDropdown(container).style.inlineSize).toBe('465px');
    });

    test('applying the new position does not trigger another recalculation', async () => {
      const { rerender } = render(<ContentDropdown items={['short']} />);
      rerender(<ContentDropdown items={['short', 'another item']} />);
      (calculatePosition as jest.Mock).mockClear();
      await flushContentChanges();
      expect(calculatePosition).toHaveBeenCalledTimes(1);
      await flushContentChanges();
      expect(calculatePosition).toHaveBeenCalledTimes(1);
    });

    test('keeps the attachment sides it opened with when content grows', async () => {
      const { rerender } = render(<ContentDropdown items={['short']} />);
      (calculatePosition as jest.Mock).mockClear();
      rerender(<ContentDropdown items={['short', 'a much longer item']} />);
      await flushContentChanges();
      const args = (calculatePosition as jest.Mock).mock.calls[0];
      expect(args[args.length - 1]).toEqual({ dropBlockStart: false, dropInlineStart: false });
    });

    test('chooses the attachment sides freely when it opens', () => {
      (calculatePosition as jest.Mock).mockClear();
      render(<ContentDropdown items={['short']} />);
      const args = (calculatePosition as jest.Mock).mock.calls[0];
      expect(args[args.length - 1]).toBeUndefined();
    });

    test('skips measuring when the dropdown is already at its max width', async () => {
      mockCalculatedInlineSize('465px', 465);
      const { rerender } = render(<MaxWidthDropdown items={['short']} />);
      (calculatePosition as jest.Mock).mockClear();
      rerender(<MaxWidthDropdown items={['short', 'another item']} />);
      await flushContentChanges();
      expect(calculatePosition).not.toHaveBeenCalled();
    });

    test('skips measuring when the dropdown is at the widest its attachment side allows', async () => {
      mockCalculatedInlineSize('350px', 350);
      const { rerender } = render(<MaxWidthDropdown items={['short']} />);
      (calculatePosition as jest.Mock).mockClear();
      rerender(<MaxWidthDropdown items={['short', 'another item']} />);
      await flushContentChanges();
      expect(calculatePosition).not.toHaveBeenCalled();
    });

    test('measures again after the viewport changes, because the space on the attachment side may have grown', async () => {
      mockCalculatedInlineSize('350px', 350);
      const { rerender } = render(<MaxWidthDropdown items={['short']} />);
      fireEvent(window, new Event('resize'));
      (calculatePosition as jest.Mock).mockClear();
      rerender(<MaxWidthDropdown items={['short', 'another item']} />);
      await flushContentChanges();
      expect(calculatePosition).toHaveBeenCalledTimes(1);
    });

    test('measures again after maxWidth changes, because the width limit may have grown', async () => {
      mockCalculatedInlineSize('300px', 300);
      const { container, rerender } = render(<MaxWidthDropdown items={['short']} maxWidth={300} />);
      rerender(<MaxWidthDropdown items={['short']} maxWidth={465} />);

      mockCalculatedInlineSize('465px', 465);
      (calculatePosition as jest.Mock).mockClear();
      rerender(<MaxWidthDropdown items={['short', 'a much longer item']} maxWidth={465} />);
      await flushContentChanges();
      expect(calculatePosition).toHaveBeenCalledTimes(1);
      expect(getOpenDropdown(container).style.inlineSize).toBe('465px');
    });

    test('measures content that changes in the same render as maxWidth', async () => {
      mockCalculatedInlineSize('300px', 300);
      const { container, rerender } = render(<MaxWidthDropdown items={['short']} maxWidth={300} />);

      mockCalculatedInlineSize('465px', 465);
      (calculatePosition as jest.Mock).mockClear();
      rerender(<MaxWidthDropdown items={['short', 'a much longer item']} maxWidth={465} />);
      await flushContentChanges();
      expect(calculatePosition).toHaveBeenCalledTimes(1);
      expect(getOpenDropdown(container).style.inlineSize).toBe('465px');
    });

    test('keeps skipping while the list inside the dropdown scrolls', async () => {
      mockCalculatedInlineSize('350px', 350);
      const { container, rerender } = render(<MaxWidthDropdown items={['short']} />);
      fireEvent.scroll(getOpenDropdown(container).querySelector('ul')!);
      (calculatePosition as jest.Mock).mockClear();
      rerender(<MaxWidthDropdown items={['short', 'another item']} />);
      await flushContentChanges();
      expect(calculatePosition).not.toHaveBeenCalled();
    });

    describe('layout restoration around measuring', () => {
      function ScrollableDropdown({ items }: { items: string[] }) {
        return (
          <Dropdown
            trigger={<button />}
            open={true}
            content={
              <ul data-testid="list">
                {items.map(item => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            }
          />
        );
      }

      function makeScrollable(element: HTMLElement) {
        let scrollTop = 0;
        Object.defineProperty(element, 'scrollTop', {
          configurable: true,
          get: () => scrollTop,
          set: (value: number) => {
            scrollTop = value;
          },
        });
      }

      function mockMeasurementThatResetsScroll(list: HTMLElement, inlineSize: string) {
        (calculatePosition as jest.Mock).mockImplementation((...args: unknown[]) => {
          list.scrollTop = 0;
          const [position, triggerBox] = originalCalculatePosition(...args);
          return [{ ...position, inlineSize }, triggerBox, Number.MAX_VALUE];
        });
      }

      test('restores the scroll position after growing', async () => {
        mockCalculatedInlineSize('300px');
        const { container, rerender } = render(<ScrollableDropdown items={['a', 'b']} />);
        const list = screen.getByTestId('list');
        makeScrollable(list);
        list.scrollTop = 120;

        mockMeasurementThatResetsScroll(list, '465px');
        rerender(<ScrollableDropdown items={['a', 'b', 'a much longer item']} />);
        await flushContentChanges();
        expect(getOpenDropdown(container).style.inlineSize).toBe('465px');
        expect(list.scrollTop).toBe(120);
      });

      test('restores the scroll position, styles and classes when the content does not need more room', async () => {
        mockCalculatedInlineSize('465px');
        const { container, rerender } = render(<ScrollableDropdown items={['a', 'b']} />);
        const list = screen.getByTestId('list');
        makeScrollable(list);
        list.scrollTop = 120;
        const dropdown = getOpenDropdown(container);
        const verticalContainer = list.parentElement!;
        const before = {
          dropdownStyle: dropdown.style.cssText,
          dropdownClassName: dropdown.className,
          verticalContainerStyle: verticalContainer.style.cssText,
        };

        mockMeasurementThatResetsScroll(list, '300px');
        rerender(<ScrollableDropdown items={['a', 'b', 'c']} />);
        await flushContentChanges();
        expect(calculatePosition).toHaveBeenCalled();
        expect({
          dropdownStyle: dropdown.style.cssText,
          dropdownClassName: dropdown.className,
          verticalContainerStyle: verticalContainer.style.cssText,
        }).toEqual(before);
        expect(list.scrollTop).toBe(120);
      });
    });

    describe('contentKey changes while open', () => {
      function KeyedDropdown({ contentKey, open = true }: { contentKey: string; open?: boolean }) {
        return <Dropdown trigger={<button />} open={open} contentKey={contentKey} content={<div>{contentKey}</div>} />;
      }

      test('lay the dropdown out again, so it can shrink or change its attachment sides', () => {
        mockCalculatedInlineSize('465px');
        const { container, rerender } = render(<KeyedDropdown contentKey="loading" />);

        mockCalculatedInlineSize('300px');
        (calculatePosition as jest.Mock).mockClear();
        rerender(<KeyedDropdown contentKey="options" />);
        expect(calculatePosition).toHaveBeenCalledTimes(1);
        const args = (calculatePosition as jest.Mock).mock.calls[0];
        expect(args[args.length - 1]).toBeUndefined();
        expect(getOpenDropdown(container).style.inlineSize).toBe('300px');
      });

      test('still size the dropdown freely when it opens', () => {
        mockCalculatedInlineSize('465px');
        const { container, rerender } = render(<KeyedDropdown contentKey="loading" />);
        rerender(<KeyedDropdown contentKey="loading" open={false} />);

        mockCalculatedInlineSize('300px');
        (calculatePosition as jest.Mock).mockClear();
        rerender(<KeyedDropdown contentKey="options" />);
        const args = (calculatePosition as jest.Mock).mock.calls[0];
        expect(args[args.length - 1]).toBeUndefined();
        expect(getOpenDropdown(container).style.inlineSize).toBe('300px');
      });
    });

    test('cancels a pending recalculation and stops observing when it closes', async () => {
      const { rerender } = render(<Dropdown trigger={<button />} open={true} content={<div>a</div>} />);
      rerender(<Dropdown trigger={<button />} open={true} content={<div>b</div>} />);
      await act(async () => {
        await Promise.resolve();
      });
      rerender(<Dropdown trigger={<button />} open={false} content={<div>b</div>} />);
      (calculatePosition as jest.Mock).mockClear();
      rerender(<Dropdown trigger={<button />} open={false} content={<div>c</div>} />);
      await flushContentChanges();
      expect(calculatePosition).not.toHaveBeenCalled();
    });

    test('recalculates an interior dropdown with fixed attachment sides when its content grows', async () => {
      const renderInterior = (items: string[]) => (
        <Dropdown
          trigger={<button />}
          open={true}
          interior={true}
          content={
            <ul>
              {items.map(item => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          }
        />
      );
      const { rerender } = render(renderInterior(['Loading']));
      (calculatePosition as jest.Mock).mockClear();
      rerender(renderInterior(['A very long item label that needs more room']));
      await flushContentChanges();
      expect(calculatePosition).toHaveBeenCalledTimes(1);
      const args = (calculatePosition as jest.Mock).mock.calls[0];
      expect(args[3]).toBe(true);
      expect(args[args.length - 1]).toEqual({ dropBlockStart: false, dropInlineStart: false });
    });

    test('does not observe centered dropdowns', async () => {
      const renderCentered = (text: string) => (
        <Dropdown trigger={<button />} open={true} preferredAlignment="center" content={<div>{text}</div>} />
      );
      const { rerender } = render(renderCentered('a'));
      (calculatePosition as jest.Mock).mockClear();
      rerender(renderCentered('a longer text'));
      await flushContentChanges();
      expect(calculatePosition).not.toHaveBeenCalled();
    });

    test('does not observe content changes while closed', async () => {
      const { rerender } = render(<Dropdown trigger={<button />} open={false} content={<div>a</div>} />);
      (calculatePosition as jest.Mock).mockClear();
      rerender(<Dropdown trigger={<button />} open={false} content={<div>b</div>} />);
      await flushContentChanges();
      expect(calculatePosition).not.toHaveBeenCalled();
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
