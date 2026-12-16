// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { act, render } from '@testing-library/react';

import Drawer from '../../../lib/components/drawer';
import { mockResizeObserver } from '../../__tests__/mock-resize-observer';

import styles from '../../../lib/components/drawer/styles.css.js';

const resize = mockResizeObserver();

// By default, a 300px footer leaves less than the minimum scrollable space in a 400px drawer.
let heights: { footer: number; drawer: number };

beforeEach(() => {
  heights = { footer: 300, drawer: 400 };
  jest.useFakeTimers();
  jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains(styles.footer)) {
      return { height: heights.footer } as DOMRect;
    }
    return { height: this.classList.contains(styles.drawer) ? heights.drawer : 400 } as DOMRect;
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

function findFooter() {
  return document.querySelector(`.${styles.footer}`)!;
}

function resizeAndWait(element: Element, height: number) {
  resize(element, 300, height);
  act(() => {
    jest.advanceTimersByTime(200);
  });
}

test('observes the footer of a fixed drawer, which mounts in a portal after the drawer', () => {
  render(<Drawer position="fixed" footer="Footer" />);
  expect(findFooter()).toHaveClass(styles['is-sticky']);

  resizeAndWait(document.querySelector(`.${styles.drawer}`)!, 400);

  expect(findFooter()).not.toHaveClass(styles['is-sticky']);
});

test('measures a footer that is added after the drawer mounts', () => {
  const { rerender } = render(<Drawer>Content</Drawer>);
  rerender(<Drawer footer="Footer">Content</Drawer>);

  expect(findFooter()).not.toHaveClass(styles['is-sticky']);
});

test('re-measures an in-flow drawer whose content grows inside a parent of fixed height', () => {
  heights = { footer: 100, drawer: 200 };
  const { container } = render(<Drawer footer="Footer">Content</Drawer>);
  resizeAndWait(container, 1000);
  expect(findFooter()).not.toHaveClass(styles['is-sticky']);

  heights.drawer = 400;
  resizeAndWait(document.querySelector(`.${styles.drawer}`)!, 400);

  expect(findFooter()).toHaveClass(styles['is-sticky']);
});
