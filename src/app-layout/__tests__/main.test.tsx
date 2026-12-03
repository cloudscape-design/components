// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import * as React from 'react';
import { useLayoutEffect } from 'react';
import { render, waitFor } from '@testing-library/react';

import '../../__a11y__/to-validate-a11y';
import AppLayout from '../../../lib/components/app-layout';
import { useGlobalScrollPadding } from '../../../lib/components/app-layout/utils/use-global-scroll-padding';
import { AppLayoutWrapper } from '../../../lib/components/test-utils/dom';
import { renderHook } from '../../__tests__/render-hook';
import { describeEachAppLayout, renderComponent, testDrawer } from './utils';

import mobileStyles from '../../../lib/components/app-layout/mobile-toolbar/styles.css.js';
import sharedStyles from '../../../lib/components/app-layout/styles.css.js';

jest.mock('@cloudscape-design/component-toolkit/internal', () => ({
  ...jest.requireActual('@cloudscape-design/component-toolkit/internal'),
  useResizeObserver: (getElement: any, onObserve: any) => {
    useLayoutEffect(() => {
      if (typeof getElement === 'function') {
        const element = getElement();
        if (element) {
          // Extract height from inline styles for JSDOM compatibility
          const height = parseInt(element.style.height) || 0;
          onObserve({ borderBoxHeight: height });
        }
      }
    }, [getElement, onObserve]);
  },
}));

test('does not render mobile mode by default', () => {
  const { wrapper } = renderComponent(<AppLayout />);
  expect(wrapper.findByClassName(mobileStyles['mobile-bar'])).toBeFalsy();
});

test('should not create a new stacking context by default', () => {
  const { wrapper } = renderComponent(<AppLayout />);
  expect(wrapper.getElement()).not.toHaveClass(sharedStyles['root-no-scroll']);
});

test('should create a new stacking context when body scroll is disabled', () => {
  const { wrapper } = renderComponent(<AppLayout disableBodyScroll={true} />);
  expect(wrapper.getElement()).toHaveClass(sharedStyles['root-no-scroll']);
});

describeEachAppLayout({ themes: ['classic', 'refresh-toolbar'], sizes: ['desktop', 'mobile'] }, ({ theme, size }) => {
  describe.each([
    [
      'navigation',
      {
        propName: 'navigationOpen',
        handlerName: 'onNavigationChange',
        findOpenElement: (wrapper: AppLayoutWrapper) => wrapper.findOpenNavigationPanel(),
        findToggle: (wrapper: AppLayoutWrapper) => wrapper.findNavigationToggle(),
        findClose: (wrapper: AppLayoutWrapper) => wrapper.findNavigationClose(),
      },
    ],
    [
      'tools',
      {
        propName: 'toolsOpen',
        handlerName: 'onToolsChange',
        findOpenElement: (wrapper: AppLayoutWrapper) => wrapper.findOpenToolsPanel(),
        findToggle: (wrapper: AppLayoutWrapper) => wrapper.findToolsToggle(),
        findClose: (wrapper: AppLayoutWrapper) => wrapper.findToolsClose(),
      },
    ],
  ] as const)('%s', (name, { propName, handlerName, findToggle, findOpenElement, findClose }) => {
    test('property is controlled', () => {
      const onChange = jest.fn();
      const { wrapper, rerender } = renderComponent(<AppLayout {...{ [propName]: false, [handlerName]: onChange }} />);
      findToggle(wrapper).click();
      expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ detail: { open: true } }));
      expect(findOpenElement(wrapper)).toBeFalsy();

      rerender(<AppLayout {...{ [propName]: true, [handlerName]: onChange }} />);
      findClose(wrapper).click();
      expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ detail: { open: false } }));
      expect(findOpenElement(wrapper)).toBeTruthy();
    });

    (size === 'mobile' ? test : test.skip)('when property is not set, toggles the visibility without handler', () => {
      const { wrapper } = renderComponent(<AppLayout />);
      expect(findOpenElement(wrapper)).toBeFalsy();
      findToggle(wrapper).click();
      expect(findOpenElement(wrapper)).toBeTruthy();
    });
  });

  describe('drawers', () => {
    const findElement = (wrapper: AppLayoutWrapper) => wrapper.findActiveDrawer()!;
    const findToggle = (wrapper: AppLayoutWrapper) => wrapper.findDrawersTriggers()![0];
    const findClose = (wrapper: AppLayoutWrapper) => wrapper.findActiveDrawerCloseButton()!;

    test('property is controlled', () => {
      const onChange = jest.fn();
      const { wrapper, rerender } = renderComponent(
        <AppLayout activeDrawerId={null} onDrawerChange={event => onChange(event.detail)} drawers={[testDrawer]} />
      );

      expect(findElement(wrapper)).toBeNull();
      findToggle(wrapper).click();
      expect(onChange).toHaveBeenCalledWith({ activeDrawerId: 'security' });

      rerender(
        <AppLayout
          activeDrawerId={testDrawer.id}
          onDrawerChange={event => onChange(event.detail)}
          drawers={[testDrawer]}
        />
      );

      expect(findElement(wrapper)).not.toBeNull();
      findClose(wrapper).click();
      expect(onChange).toHaveBeenCalledWith({ activeDrawerId: null });
    });
  });

  describe('Content height calculation', () => {
    test('should take the full page height by default', () => {
      const { wrapper } = renderComponent(<AppLayout />);
      expect(wrapper.getElement()).toHaveStyle({ minBlockSize: 'calc(100vh - 0px)' });
    });

    test('should include header and footer in the calculation', async () => {
      const { wrapper } = renderComponent(
        <div id="b">
          <div style={{ height: 40 }} id="h" />
          <AppLayout />
          <div style={{ height: 35 }} id="f" />
        </div>
      );
      await waitFor(() => expect(wrapper.getElement()).toHaveStyle({ minBlockSize: 'calc(100vh - 75px)' }));
    });

    (theme !== 'classic' ? test : test.skip)('should set the header height to the scrolling element', () => {
      Object.defineProperty(document, 'scrollingElement', { value: document.body });
      renderComponent(
        <div id="b">
          <div style={{ height: 40 }} id="h" />
          <AppLayout />
        </div>
      );

      // Note: The toolbar height in jsdom environment is calculated as `0`.
      // For this reason both `refresh` and `refresh-toolbar` only consider the height of `#h` element which is `40px`.
      // We have covered this case with real values in integration tests.
      expect(document.scrollingElement).toHaveStyle('scroll-padding-top: 40px');
    });

    test('should use alternative header and footer selector', async () => {
      const { wrapper } = renderComponent(
        <>
          <div style={{ height: 20 }} id="header" />
          <AppLayout headerSelector="#header" footerSelector="#footer" />
          <div style={{ height: 25 }} id="footer" />
        </>
      );
      await waitFor(() => expect(wrapper.getElement()).toHaveStyle({ minBlockSize: 'calc(100vh - 45px)' }));
    });

    // disableBodyScroll is not supported in this version
    (theme === 'refresh-toolbar' ? test.skip : test)(
      'should set height instead of min-height when the body scroll is disabled',
      () => {
        const { wrapper } = renderComponent(<AppLayout disableBodyScroll={true} />);
        const { blockSize, minBlockSize } = wrapper.getElement().style;
        expect({ blockSize, minBlockSize }).toEqual({ blockSize: 'calc(100vh - 0px)', minBlockSize: '' });
      }
    );
  });

  (size === 'mobile' ? test : test.skip)('a11y', async () => {
    const { container } = renderComponent(
      <AppLayout
        navigationOpen={true}
        toolsOpen={true}
        splitPanelOpen={true}
        navigation={<div></div>}
        content={<div></div>}
        notifications={<div></div>}
        breadcrumbs={<div></div>}
        splitPanel={<div></div>}
        ariaLabels={{
          drawers: 'Drawers',
          navigationToggle: 'Open navigation',
          navigationClose: 'Close navigation',
          toolsToggle: 'Open tools',
          toolsClose: 'Close tools',
        }}
      />
    );
    await expect(container).toValidateA11y();
  });
});

describeEachAppLayout({ themes: ['refresh', 'refresh-toolbar'], sizes: ['desktop'] }, () => {
  describe('Global scroll padding with focus inside the header', () => {
    beforeEach(() => {
      Object.defineProperty(document, 'scrollingElement', { value: document.body });
      document.body.style.scrollPaddingTop = '';
    });

    function renderWithHeaderInput(props: { headerSelector?: string } = {}) {
      renderComponent(
        <div id="b">
          <div style={{ height: 40 }} id="h">
            <input data-testid="header-input" />
            <button data-testid="header-button">Header button</button>
          </div>
          <AppLayout {...props} content={<button data-testid="content-button">Content button</button>} />
        </div>
      );
      const find = (testId: string) => document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)!;
      return {
        headerInput: find('header-input'),
        headerButton: find('header-button'),
        contentButton: find('content-button'),
      };
    }

    test('removes the scroll padding while an element inside the header is focused', () => {
      const { headerInput } = renderWithHeaderInput();
      expect(document.body.style.scrollPaddingTop).toBe('40px');

      headerInput.focus();
      expect(document.body.style.scrollPaddingTop).toBe('');
    });

    test('keeps the scroll padding removed when the focus moves between elements inside the header', () => {
      const { headerInput, headerButton } = renderWithHeaderInput();
      headerInput.focus();
      headerButton.focus();
      expect(document.body.style.scrollPaddingTop).toBe('');
    });

    test('restores the scroll padding when the focus moves from the header to the content', () => {
      const { headerInput, contentButton } = renderWithHeaderInput();
      headerInput.focus();
      contentButton.focus();
      expect(document.body.style.scrollPaddingTop).toBe('40px');
    });

    test('restores the scroll padding when the focus leaves the header element', () => {
      const { headerInput } = renderWithHeaderInput();
      headerInput.focus();
      headerInput.blur();
      expect(document.body.style.scrollPaddingTop).toBe('40px');
    });

    test('uses the custom header selector to detect the focus inside the header', () => {
      renderComponent(
        <>
          <div style={{ height: 30 }} id="custom-header">
            <input data-testid="custom-header-input" />
          </div>
          <div id="b">
            <div id="h">
              <input data-testid="default-header-input" />
            </div>
          </div>
          <AppLayout headerSelector="#custom-header" />
        </>
      );
      expect(document.body.style.scrollPaddingTop).toBe('30px');

      document.querySelector<HTMLElement>('[data-testid="default-header-input"]')!.focus();
      expect(document.body.style.scrollPaddingTop).toBe('30px');

      document.querySelector<HTMLElement>('[data-testid="custom-header-input"]')!.focus();
      expect(document.body.style.scrollPaddingTop).toBe('');
    });
  });
});

// The public AppLayout always passes a `headerSelector`, but the app layout state can be loaded
// by a newer version of the implementation than the root that passes the props.
describe('Global scroll padding without a header selector', () => {
  beforeEach(() => {
    Object.defineProperty(document, 'scrollingElement', { value: document.body });
    document.body.style.scrollPaddingTop = '';
  });

  test('keeps the scroll padding when an element inside the default header is focused', () => {
    render(
      <div id="b">
        <div id="h">
          <input data-testid="header-input" />
        </div>
      </div>
    );
    renderHook(() => useGlobalScrollPadding(40));
    expect(document.body.style.scrollPaddingTop).toBe('40px');

    document.querySelector<HTMLElement>('[data-testid="header-input"]')!.focus();
    expect(document.body.style.scrollPaddingTop).toBe('40px');
  });
});
