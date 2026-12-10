// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import React, { useState } from 'react';
import { act, fireEvent, render } from '@testing-library/react';

import { warnOnce } from '@cloudscape-design/component-toolkit/internal';

import Drawer, { DrawerProps } from '../../../lib/components/drawer';
import createWrapper from '../../../lib/components/test-utils/dom';

import drawerStyles from '../../../lib/components/drawer/styles.css.js';

jest.mock('@cloudscape-design/component-toolkit/internal', () => ({
  ...jest.requireActual('@cloudscape-design/component-toolkit/internal'),
  warnOnce: jest.fn(),
}));

// jsdom has no layout: report the frame's inline style as its rendered size.
function mockRenderedSize() {
  const sizeOf = (element: HTMLElement, property: 'inlineSize' | 'blockSize') =>
    element.classList.contains(drawerStyles['resizable-frame']) ? parseInt(element.style[property]) || 0 : 0;
  jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return sizeOf(this, 'inlineSize');
  });
  jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return sizeOf(this, 'blockSize');
  });
}

beforeEach(() => mockRenderedSize());
afterEach(() => {
  jest.restoreAllMocks();
  (warnOnce as jest.Mock).mockReset();
});

const drawerRef: React.MutableRefObject<DrawerProps.Ref | null> = { current: null };

function ControlledDrawer({ initialSize, ...props }: Partial<DrawerProps> & { initialSize?: number }) {
  const [size, setSize] = useState(initialSize);
  return (
    <Drawer
      ref={drawerRef}
      position="fixed"
      placement="end"
      resizable={true}
      header="Header"
      size={size}
      {...props}
      onResize={event => {
        props.onResize?.(event);
        setSize(event.detail.size);
      }}
    >
      Content
    </Drawer>
  );
}

function renderResizableDrawer(props: Partial<DrawerProps> & { initialSize?: number } = {}) {
  const { container } = render(<ControlledDrawer {...props} />);
  const drawer = createWrapper(container).findDrawer() ?? createWrapper().findDrawer()!;
  const handle = drawer.findResizeHandle()!.getElement();
  const frame = drawer.findByClassName(drawerStyles['resizable-frame'])!.getElement();
  return { drawer, handle, frame };
}

function pressKey(element: HTMLElement, key: string) {
  const keyCode = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Home: 36, End: 35 }[key];
  fireEvent.keyDown(element, { key, keyCode });
}

test('does not render a resize handle when the drawer is not resizable', () => {
  const { container } = render(<Drawer position="fixed" placement="end" size={300} />);
  const drawer = createWrapper(container).findDrawer() ?? createWrapper().findDrawer()!;
  expect(drawer.findResizeHandle()).toBeNull();
  expect(drawer.findByClassName(drawerStyles['resizable-frame'])).toBeNull();
});

test.each([
  { placement: 'start', growKey: 'ArrowRight', shrinkKey: 'ArrowLeft', sizeProperty: 'inlineSize' },
  { placement: 'end', growKey: 'ArrowLeft', shrinkKey: 'ArrowRight', sizeProperty: 'inlineSize' },
  { placement: 'top', growKey: 'ArrowDown', shrinkKey: 'ArrowUp', sizeProperty: 'blockSize' },
  { placement: 'bottom', growKey: 'ArrowUp', shrinkKey: 'ArrowDown', sizeProperty: 'blockSize' },
] as const)(
  'placement=$placement: grows with $growKey and shrinks with $shrinkKey',
  ({ placement, growKey, shrinkKey, sizeProperty }) => {
    const onResize = jest.fn();
    const { handle, frame } = renderResizableDrawer({ placement, initialSize: 300, onResize });
    expect(frame.style[sizeProperty]).toBe('300px');

    pressKey(handle, growKey);
    expect(onResize).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { size: 310 } }));
    expect(frame.style[sizeProperty]).toBe('310px');

    pressKey(handle, shrinkKey);
    expect(onResize).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { size: 300 } }));
    expect(frame.style[sizeProperty]).toBe('300px');
  }
);

test.each(['static', 'sticky', 'absolute', 'fixed'] as const)(
  'position=%s: applies the size to the drawer',
  position => {
    const { frame } = renderResizableDrawer({ position, placement: 'bottom', initialSize: 250 });
    expect(frame.style.blockSize).toBe('250px');
  }
);

test('uses 290px when the size is not set', () => {
  const { frame } = renderResizableDrawer();
  expect(frame.style.inlineSize).toBe('290px');
});

test('keeps the size within minSize and maxSize', () => {
  const onResize = jest.fn();
  const { handle } = renderResizableDrawer({ initialSize: 300, minSize: 250, maxSize: 400, onResize });

  pressKey(handle, 'Home');
  expect(onResize).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { size: 400 } }));
  pressKey(handle, 'End');
  expect(onResize).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { size: 250 } }));
});

test('limits the size to the viewport when maxSize is not set', () => {
  const onResize = jest.fn();
  const { handle } = renderResizableDrawer({ initialSize: 300, onResize });

  pressKey(handle, 'Home');
  expect(onResize).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { size: window.innerWidth } }));
});

test('keeps the size when onResize does not update it', () => {
  const onResize = jest.fn();
  const { container } = render(<Drawer position="fixed" resizable={true} size={300} onResize={onResize} />);
  const drawer = createWrapper(container).findDrawer() ?? createWrapper().findDrawer()!;

  pressKey(drawer.findResizeHandle()!.getElement(), 'ArrowLeft');
  expect(onResize).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { size: 310 } }));
  expect(drawer.findByClassName(drawerStyles['resizable-frame'])!.getElement().style.inlineSize).toBe('300px');
});

test('warns when the drawer is resizable without an onResize handler', () => {
  render(<Drawer position="fixed" resizable={true} size={300} />);
  expect(warnOnce).toHaveBeenCalledWith(
    'Drawer',
    'You provided `resizable` without an `onResize` handler. The drawer will not respond to resize actions.'
  );
});

test('resizes with the pointer', () => {
  const onResize = jest.fn();
  const { handle, frame } = renderResizableDrawer({ initialSize: 300, onResize });
  jest.spyOn(frame, 'getBoundingClientRect').mockReturnValue({ left: 700, right: 1000, width: 300 } as DOMRect);

  // jsdom has no PointerEvent, and fireEvent.pointerMove drops clientX.
  fireEvent(handle, new MouseEvent('pointerdown', { clientX: 700, bubbles: true }));
  fireEvent(document, new MouseEvent('pointermove', { clientX: 600 }));
  fireEvent.pointerUp(document);
  expect(onResize).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { size: 400 } }));
  expect(frame.style.inlineSize).toBe('400px');

  fireEvent(document, new MouseEvent('pointermove', { clientX: 500 }));
  expect(onResize).toHaveBeenCalledTimes(1);
});

test('sets the size with the ref', () => {
  const onResize = jest.fn();
  const { frame } = renderResizableDrawer({ initialSize: 300, onResize });

  act(() => drawerRef.current!.setSize(350));
  expect(onResize).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { size: 350 } }));
  expect(frame.style.inlineSize).toBe('350px');
});

test('labels the resize handle', () => {
  const { handle } = renderResizableDrawer({
    i18nStrings: { resizeHandleAriaLabel: 'Resize drawer', resizeHandleTooltipText: 'Drag to resize' },
  });
  expect(handle).toHaveAttribute('aria-label', 'Resize drawer');
});
