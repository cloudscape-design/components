// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import { KeyboardAndUAPSensor } from '../../../../../lib/components/internal/components/sortable-area/keyboard-sensor';

// Like the React root container, `root` is an ancestor of the element that receives the key.
let root: HTMLElement;
let target: HTMLButtonElement;

function createSensorOnTarget() {
  const item = document.createElement('li');
  document.body.append(item);
  const handlers = {
    onStart: jest.fn(),
    onMove: jest.fn(),
    onEnd: jest.fn(),
    onCancel: jest.fn(),
    coordinateGetter: jest.fn(),
  };
  let sensor: KeyboardAndUAPSensor | undefined;
  target.addEventListener('click', event => {
    sensor = new KeyboardAndUAPSensor({
      active: 'item',
      activeNode: { node: { current: item } },
      context: { current: {} },
      event,
      onStart: handlers.onStart,
      onMove: handlers.onMove,
      onEnd: handlers.onEnd,
      onCancel: handlers.onCancel,
      options: { coordinateGetter: handlers.coordinateGetter },
    } as any);
  });
  target.click();
  return { sensor: sensor!, target, item, handlers };
}

/** Dispatches a key on the target, inside `root`, and reports what a listener further up (window, bubble phase) saw. */
function pressKey(code: string) {
  const reachedWindow = jest.fn();
  window.addEventListener('keydown', reachedWindow);
  const event = new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  window.removeEventListener('keydown', reachedWindow);
  return { reachedWindow: reachedWindow.mock.calls.length > 0, defaultPrevented: event.defaultPrevented };
}

beforeEach(() => {
  jest.useFakeTimers();
  root = document.createElement('div');
  target = document.createElement('button');
  root.append(target);
  document.body.append(root);
});

afterEach(() => {
  jest.useRealTimers();
  document.body.innerHTML = '';
});

describe('KeyboardAndUAPSensor', () => {
  test('cancels the drag with Escape and stops the event, also when an ancestor would stop it', () => {
    const { handlers } = createSensorOnTarget();
    jest.runAllTimers();
    const ancestorListener = jest.fn((event: Event) => event.stopPropagation());
    root.addEventListener('keydown', ancestorListener);

    const { reachedWindow, defaultPrevented } = pressKey('Escape');

    expect(handlers.onCancel).toHaveBeenCalledTimes(1);
    expect(defaultPrevented).toBe(true);
    expect(ancestorListener).not.toHaveBeenCalled();
    expect(reachedWindow).toBe(false);
  });

  test('does not stop Escape or react to keys once the drag has been cancelled', () => {
    const { handlers } = createSensorOnTarget();
    jest.runAllTimers();
    pressKey('Escape');
    expect(handlers.onCancel).toHaveBeenCalledTimes(1);

    const escape = pressKey('Escape');
    const arrow = pressKey('ArrowDown');

    expect(escape).toEqual({ reachedWindow: true, defaultPrevented: false });
    expect(arrow).toEqual({ reachedWindow: true, defaultPrevented: false });
    expect(handlers.onCancel).toHaveBeenCalledTimes(1);
    expect(handlers.onEnd).not.toHaveBeenCalled();
    expect(handlers.coordinateGetter).not.toHaveBeenCalled();
  });

  describe('when the dragged element is removed, for example because a modal closes', () => {
    test('cancels the drag once and adds no listeners when it is removed before they would be added', () => {
      const { item, handlers } = createSensorOnTarget();

      item.remove();
      jest.runAllTimers();
      expect(handlers.onCancel).toHaveBeenCalledTimes(1);

      const escape = pressKey('Escape');
      const arrow = pressKey('ArrowDown');
      window.dispatchEvent(new Event('resize'));

      expect(escape).toEqual({ reachedWindow: true, defaultPrevented: false });
      expect(arrow).toEqual({ reachedWindow: true, defaultPrevented: false });
      expect(handlers.onCancel).toHaveBeenCalledTimes(1);
      expect(handlers.onEnd).not.toHaveBeenCalled();
      expect(handlers.onMove).not.toHaveBeenCalled();
      expect(handlers.coordinateGetter).not.toHaveBeenCalled();
    });

    test('does not stop the first Escape when it is removed during the drag, and detaches', () => {
      const { item, handlers } = createSensorOnTarget();
      jest.runAllTimers();

      item.remove();
      const firstEscape = pressKey('Escape');

      expect(firstEscape).toEqual({ reachedWindow: true, defaultPrevented: false });
      expect(handlers.onCancel).toHaveBeenCalledTimes(1);

      const secondEscape = pressKey('Escape');
      const arrow = pressKey('ArrowDown');

      expect(secondEscape).toEqual({ reachedWindow: true, defaultPrevented: false });
      expect(arrow).toEqual({ reachedWindow: true, defaultPrevented: false });
      expect(handlers.onCancel).toHaveBeenCalledTimes(1);
      expect(handlers.coordinateGetter).not.toHaveBeenCalled();
    });

    test('does not act on the arrow keys that follow', () => {
      const { item, handlers } = createSensorOnTarget();
      jest.runAllTimers();

      item.remove();
      const arrow = pressKey('ArrowDown');

      expect(arrow).toEqual({ reachedWindow: true, defaultPrevented: false });
      expect(handlers.coordinateGetter).not.toHaveBeenCalled();
      expect(handlers.onMove).not.toHaveBeenCalled();
    });
  });

  test('does not stop Escape when no drag is active', () => {
    jest.runAllTimers();
    expect(pressKey('Escape')).toEqual({ reachedWindow: true, defaultPrevented: false });
  });

  describe.each([
    ['the focus leaves the drag handle', (target: HTMLElement) => target.dispatchEvent(new Event('blur')), 'onEnd'],
    ['the window is resized', () => window.dispatchEvent(new Event('resize')), 'onCancel'],
    ['the page visibility changes', () => window.dispatchEvent(new Event('visibilitychange')), 'onCancel'],
  ] as const)(
    'when the drag ends before the keyboard listeners are added, because %s',
    (_name, endDrag, endHandler) => {
      test('does not add the listeners and does not swallow later keys', () => {
        const { target, handlers } = createSensorOnTarget();

        endDrag(target);
        expect(handlers[endHandler]).toHaveBeenCalledTimes(1);

        jest.runAllTimers();
        const escape = pressKey('Escape');
        const arrow = pressKey('ArrowDown');

        expect(escape).toEqual({ reachedWindow: true, defaultPrevented: false });
        expect(arrow).toEqual({ reachedWindow: true, defaultPrevented: false });
        expect(handlers.onCancel).toHaveBeenCalledTimes(endHandler === 'onCancel' ? 1 : 0);
        expect(handlers.onEnd).toHaveBeenCalledTimes(endHandler === 'onEnd' ? 1 : 0);
        expect(handlers.onMove).not.toHaveBeenCalled();
        expect(handlers.coordinateGetter).not.toHaveBeenCalled();
      });
    }
  );
});
