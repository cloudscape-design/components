// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import React from 'react';
import { renderToString } from 'react-dom/server';
import { render } from '@testing-library/react';

import { StickyScrollbar } from '../../../../../lib/components/internal/components/sticky-scrollbar';
import { browserScrollbarSize } from '../../../../../lib/components/internal/utils/browser-scrollbar-size';

import styles from '../../../../../lib/components/internal/components/sticky-scrollbar/styles.css.js';

jest.mock('../../../../../lib/components/internal/utils/browser-scrollbar-size');
const browserScrollbarSizeMock = jest.mocked(browserScrollbarSize);

it('adds an offset if the scrollbar is an overlay', () => {
  const tableRef = { current: document.createElement('table') };
  const wrapperRef = { current: document.createElement('div') };

  browserScrollbarSizeMock.mockImplementation(() => ({ height: 0, width: 100 }));
  const { container } = render(<StickyScrollbar tableRef={tableRef} wrapperRef={wrapperRef} />);
  expect(container.querySelector(`.${styles['sticky-scrollbar-offset']}`)).not.toBeNull();
});

it('adds an offset if the scrollbar occupies space but the table has sticky columns', () => {
  const tableRef = { current: document.createElement('table') };
  const wrapperRef = { current: document.createElement('div') };

  browserScrollbarSizeMock.mockImplementation(() => ({ height: 20, width: 100 }));
  const { container } = render(<StickyScrollbar tableRef={tableRef} wrapperRef={wrapperRef} hasStickyColumns={true} />);
  expect(container.querySelector(`.${styles['sticky-scrollbar-offset']}`)).not.toBeNull();
});

it('does not add an offset if the scrollbar occupies space', () => {
  const tableRef = { current: document.createElement('table') };
  const wrapperRef = { current: document.createElement('div') };

  browserScrollbarSizeMock.mockImplementation(() => ({ height: 20, width: 100 }));
  const { container } = render(<StickyScrollbar tableRef={tableRef} wrapperRef={wrapperRef} />);
  expect(container.querySelector(`.${styles['sticky-scrollbar-offset']}`)).toBeNull();
});

it('hydrates server-rendered markup without a mismatch and removes the offset if the scrollbar occupies space', () => {
  const tableRef = { current: document.createElement('table') };
  const wrapperRef = { current: document.createElement('div') };
  const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

  try {
    // The server can't measure the scrollbar, so it renders the overlay scrollbar markup.
    browserScrollbarSizeMock.mockImplementation(() => ({ height: 0, width: 0 }));
    const container = document.createElement('div');
    const serverDocument = new DOMParser().parseFromString(
      renderToString(<StickyScrollbar tableRef={tableRef} wrapperRef={wrapperRef} />),
      'text/html'
    );
    container.append(...Array.from(serverDocument.body.childNodes));
    document.body.appendChild(container);
    expect(container.querySelector(`.${styles['sticky-scrollbar-offset']}`)).not.toBeNull();

    // The client has classic scrollbars.
    browserScrollbarSizeMock.mockImplementation(() => ({ height: 20, width: 100 }));
    render(<StickyScrollbar tableRef={tableRef} wrapperRef={wrapperRef} />, { container, hydrate: true });

    expect(consoleErrorSpy).not.toHaveBeenCalled();
    expect(container.querySelector(`.${styles['sticky-scrollbar-offset']}`)).toBeNull();
  } finally {
    consoleErrorSpy.mockRestore();
  }
});

describe('resize observation', () => {
  type ObserverCallback = (entries: ResizeObserverEntry[]) => void;
  let observers: { callback: ObserverCallback; targets: Element[] }[] = [];

  class FakeResizeObserver {
    private record: { callback: ObserverCallback; targets: Element[] };
    constructor(callback: ObserverCallback) {
      this.record = { callback, targets: [] };
      observers.push(this.record);
    }
    observe(target: Element) {
      this.record.targets.push(target);
    }
    unobserve() {}
    disconnect() {}
  }

  const originalResizeObserver = window.ResizeObserver;
  beforeEach(() => {
    observers = [];
    window.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;
    jest.useFakeTimers();
    browserScrollbarSizeMock.mockImplementation(() => ({ height: 20, width: 100 }));
  });
  afterEach(() => {
    window.ResizeObserver = originalResizeObserver;
    jest.useRealTimers();
  });

  function setInlineSize(element: HTMLElement, width: number) {
    element.getBoundingClientRect = () =>
      ({ width, height: 100, top: 0, left: 0, right: width, bottom: 100 }) as DOMRect;
  }

  function renderScrollbar() {
    const table = document.createElement('table');
    const wrapper = document.createElement('div');
    setInlineSize(table, 400);
    setInlineSize(wrapper, 500);
    const result = render(<StickyScrollbar tableRef={{ current: table }} wrapperRef={{ current: wrapper }} />);
    const scrollbar = result.container.querySelector(`.${styles['sticky-scrollbar']}`)!;
    return { table, wrapper, scrollbar };
  }

  it('shows the scrollbar in the next frame after the table grows wider than the wrapper', () => {
    const { table, scrollbar } = renderScrollbar();
    expect(scrollbar).not.toHaveClass(styles['sticky-scrollbar-visible']);

    setInlineSize(table, 1000);
    observers.forEach(({ callback }) => callback([]));
    // Changing the layout while the browser delivers resize notifications would leave some of them undelivered.
    expect(scrollbar).not.toHaveClass(styles['sticky-scrollbar-visible']);

    jest.runAllTimers();
    expect(scrollbar).toHaveClass(styles['sticky-scrollbar-visible']);
  });

  it('observes the table and the wrapper once, even after its layout state changes', () => {
    const { table, wrapper } = renderScrollbar();

    // The client-side scrollbar measurement re-renders the component after mount.
    const targets = observers.flatMap(observer => observer.targets);
    expect(targets.filter(element => element === table)).toHaveLength(1);
    expect(targets.filter(element => element === wrapper)).toHaveLength(1);
  });
});
