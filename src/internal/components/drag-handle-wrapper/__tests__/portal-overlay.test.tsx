// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import React, { createRef } from 'react';
import { render, waitFor } from '@testing-library/react';

import PortalOverlay from '../../../../../lib/components/internal/components/drag-handle-wrapper/portal-overlay.js';

import styles from '../../../../../lib/components/internal/components/drag-handle-wrapper/styles.css.js';

let isRtl = false;

jest.mock('@cloudscape-design/component-toolkit/internal', () => ({
  ...jest.requireActual('@cloudscape-design/component-toolkit/internal'),
  getIsRtl: jest.fn(() => isRtl),
  getLogicalBoundingClientRect: jest.fn().mockReturnValue({
    insetInlineStart: 2,
    insetBlockStart: 4,
    inlineSize: 10,
    blockSize: 20,
  }),
  getScrollInlineStart: jest.fn().mockReturnValue(0),
}));

afterEach(() => {
  isRtl = false;
  jest.restoreAllMocks();
});

function createMockRef() {
  const ref = createRef<HTMLElement>();
  render(<span ref={ref} />);

  return ref;
}

test('matches the position of the tracked element', async () => {
  const mockRef = createMockRef();
  render(
    <PortalOverlay track={mockRef} isDisabled={false}>
      <div id="overlay">Overlay</div>
    </PortalOverlay>
  );

  const portalOverlay = document.querySelector<HTMLElement>(`.${styles['portal-overlay']}`)!;
  await waitFor(() => {
    expect(portalOverlay.style.translate).toBe('2px 4px');
    expect(portalOverlay.style.width).toBe('10px');
    expect(portalOverlay.style.height).toBe('20px');
  });
});

test('matches the position of the tracked element in rtl', async () => {
  isRtl = true;
  const mockRef = createMockRef();

  render(
    <PortalOverlay track={mockRef} isDisabled={false}>
      <div id="overlay">Overlay</div>
    </PortalOverlay>
  );

  const portalOverlay = document.querySelector<HTMLElement>(`.${styles['portal-overlay']}`)!;
  await waitFor(() => {
    expect(portalOverlay.style.translate).toBe('-2px 4px');
    expect(portalOverlay.style.width).toBe('10px');
    expect(portalOverlay.style.height).toBe('20px');
  });
});

test('does not update position when disabled', async () => {
  const mockRef = createMockRef();

  render(
    <PortalOverlay track={mockRef} isDisabled={true}>
      <div id="overlay">Overlay</div>
    </PortalOverlay>
  );

  const portalOverlay = document.querySelector<HTMLElement>(`.${styles['portal-overlay']}`)!;
  await waitFor(() => {
    expect(portalOverlay.style.translate).toBeUndefined();
    expect(portalOverlay.style.width).toBe('');
    expect(portalOverlay.style.height).toBe('');
  });
});

test('resumes position updates when enabled after being disabled', async () => {
  const mockRef = createMockRef();

  const PortalOverlayWrapper = ({ isDisabled }: { isDisabled: boolean }) => (
    <PortalOverlay track={mockRef} isDisabled={isDisabled}>
      <div id="overlay">Overlay</div>
    </PortalOverlay>
  );

  const { rerender } = render(<PortalOverlayWrapper isDisabled={true} />);
  const portalOverlay = document.querySelector<HTMLElement>(`.${styles['portal-overlay']}`)!;
  await waitFor(() => {
    expect(portalOverlay.style.translate).toBeUndefined();
    expect(portalOverlay.style.width).toBe('');
    expect(portalOverlay.style.height).toBe('');
  });

  rerender(<PortalOverlayWrapper isDisabled={false} />);
  await waitFor(() => {
    expect(portalOverlay.style.translate).toBe('2px 4px');
    expect(portalOverlay.style.width).toBe('10px');
    expect(portalOverlay.style.height).toBe('20px');
  });
});

describe('when the tracked element is inside a scroll container', () => {
  function renderInScrollContainer(trackedTop: number) {
    // Any other element counts as a large box that doesn't clip the tracked element.
    jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ top: 0, bottom: 1000, left: 0, right: 1000 } as DOMRect);
    const ref = createRef<HTMLSpanElement>();
    render(
      <div style={{ overflowY: 'auto' }}>
        <span ref={ref} />
      </div>
    );
    ref.current!.parentElement!.getBoundingClientRect = () => ({ top: 0, bottom: 100, left: 0, right: 100 }) as DOMRect;
    const setTrackedTop = (top: number) => {
      ref.current!.getBoundingClientRect = () => ({ top, bottom: top + 20, left: 0, right: 10 }) as DOMRect;
    };
    setTrackedTop(trackedTop);

    const Overlay = ({ isDisabled }: { isDisabled: boolean }) => (
      <PortalOverlay track={ref} isDisabled={isDisabled}>
        <div id="overlay">Overlay</div>
      </PortalOverlay>
    );
    const { rerender } = render(<Overlay isDisabled={false} />);
    return {
      portalOverlay: document.querySelector<HTMLElement>(`.${styles['portal-overlay']}`)!,
      setTrackedTop,
      setDisabled: (isDisabled: boolean) => rerender(<Overlay isDisabled={isDisabled} />),
    };
  }

  test('shows the overlay while the tracked element is in view', async () => {
    const { portalOverlay } = renderInScrollContainer(10);
    await waitFor(() => expect(portalOverlay.style.width).toBe('10px'));
    expect(portalOverlay.style.display).toBe('');
  });

  test('hides the overlay while the tracked element is scrolled out of view', async () => {
    const { portalOverlay } = renderInScrollContainer(120);
    await waitFor(() => expect(portalOverlay.style.display).toBe('none'));
  });

  test('shows the overlay again when it is enabled while the tracked element is back in view', async () => {
    const { portalOverlay, setTrackedTop, setDisabled } = renderInScrollContainer(120);
    await waitFor(() => expect(portalOverlay.style.display).toBe('none'));

    setDisabled(true);
    setTrackedTop(10);
    setDisabled(false);
    await waitFor(() => expect(portalOverlay.style.display).toBe(''));
  });
});
