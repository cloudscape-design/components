// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useState } from 'react';
import { act, cleanup, render, waitFor } from '@testing-library/react';

import { clearMessageCache } from '@cloudscape-design/component-toolkit/internal';

import AppLayout, { AppLayoutProps } from '../../../lib/components/app-layout';
import { SharedProps } from '../../../lib/components/app-layout/visual-refresh-toolbar/state/interfaces';
import { metrics } from '../../../lib/components/internal/metrics';
import awsuiPlugins from '../../../lib/components/internal/plugins';
import { awsuiPluginsInternal } from '../../../lib/components/internal/plugins/api';
import SplitPanel from '../../../lib/components/split-panel';
import createWrapper, { AppLayoutWrapper } from '../../../lib/components/test-utils/dom';
import { describeEachAppLayout, testDrawer } from './utils';

import testUtilStyles from '../../../lib/components/app-layout/test-classes/styles.css.js';

function findToolbar(wrapper: AppLayoutWrapper) {
  return wrapper.findByClassName(testUtilStyles.toolbar);
}

function findAllToolbars() {
  return createWrapper().findAllByClassName(testUtilStyles.toolbar);
}

// Shaped like an element created by a different React version, which this React cannot render
function createForeignReactElement(type: string) {
  return {
    $$typeof: Symbol.for('react.transitional.element'),
    type,
    key: null,
    ref: null,
    props: {},
  };
}

function delay() {
  // longer than a setTimeout(..., 0) used inside the implementation
  return act(() => new Promise(resolve => setTimeout(resolve, 10)));
}

const defaultAppLayoutProps = {
  // Suppress warning in runtime drawers API
  __disableRuntimeDrawers: true,
  // use this content type to make navigation closed initially
  contentType: 'form',
} as AppLayoutProps;

async function renderAsync(jsx: React.ReactElement) {
  render(jsx);
  await delay();
  const firstLayout = createWrapper().find('[data-testid="first"]')!.findAppLayout()!;
  const secondLayout = createWrapper().find('[data-testid="second"]')!.findAppLayout()!;
  expect(findAllToolbars()).toHaveLength(1);
  expect(findToolbar(firstLayout)).toBeTruthy();
  expect(findToolbar(secondLayout)).toBeFalsy();
  return { firstLayout, secondLayout };
}

describeEachAppLayout({ themes: ['refresh-toolbar'], sizes: ['desktop'] }, () => {
  afterEach(() => {
    // force unmount for all rendered component to run clean state assertions
    cleanup();
    awsuiPlugins.appLayout.clearRegisteredDrawersForTesting();
    const state = awsuiPluginsInternal.appLayoutWidget.getStateForTesting();
    expect(state).toEqual({
      registrations: [],
    });
    jest.resetAllMocks();
  });

  test('merges navigation from two instances', async () => {
    const { firstLayout, secondLayout } = await renderAsync(
      <AppLayout
        {...defaultAppLayoutProps}
        data-testid="first"
        navigation="testing nav"
        toolsHide={true}
        content={
          <AppLayout {...defaultAppLayoutProps} data-testid="second" navigationHide={true} tools="testing tools" />
        }
      />
    );
    expect(firstLayout.findOpenNavigationPanel()).toBeFalsy();
    expect(secondLayout.findNavigation()).toBeFalsy();

    firstLayout.findNavigationToggle().click();
    expect(firstLayout.findOpenNavigationPanel()).toBeTruthy();
  });

  test('navigationHide in primary is respected when navigation is defined when merging from two instances', async () => {
    const { firstLayout, secondLayout } = await renderAsync(
      <AppLayout
        {...defaultAppLayoutProps}
        data-testid="first"
        navigation="testing nav"
        navigationHide={true}
        toolsHide={true}
        content={
          <AppLayout {...defaultAppLayoutProps} data-testid="second" navigationHide={true} tools="testing tools" />
        }
      />
    );
    expect(firstLayout.findNavigation()).toBeFalsy();
    expect(firstLayout.findNavigationToggle()).toBeFalsy();
    expect(secondLayout.findNavigation()).toBeFalsy();
    expect(secondLayout.findNavigationToggle()).toBeFalsy();
  });

  test('merges tools from two instances with where navigationHide is true in secondary', async () => {
    const { firstLayout, secondLayout } = await renderAsync(
      <AppLayout
        {...defaultAppLayoutProps}
        data-testid="first"
        toolsHide={true}
        content={<AppLayout data-testid="second" navigationHide={true} tools="testing tools" />}
      />
    );
    expect(firstLayout.findOpenToolsPanel()).toBeFalsy();
    expect(secondLayout.findOpenToolsPanel()).toBeFalsy();
    expect(createWrapper().findAllByClassName(testUtilStyles.tools)).toHaveLength(1);

    firstLayout.findToolsToggle().click();
    expect(secondLayout.findNavigation()).toBeFalsy();
    expect(secondLayout.findNavigationToggle()).toBeFalsy();
    expect(secondLayout.findOpenToolsPanel()).toBeTruthy();
  });

  test('cleans and restores the toolbar buttons when inner app layout is unmounted and mounted again', async () => {
    function ConditionalLayoutsDemo() {
      const [show, setShow] = useState(true);
      return (
        <AppLayout
          {...defaultAppLayoutProps}
          data-testid="first"
          toolsHide={true}
          content={
            show ? (
              <AppLayout
                data-testid="second"
                navigationHide={true}
                tools="testing tools"
                content={
                  <button data-testid="hide-second-layout" onClick={() => setShow(false)}>
                    Destroy inner layout
                  </button>
                }
              />
            ) : (
              <button data-testid="show-second-layout" onClick={() => setShow(true)}>
                Render inner layout
              </button>
            )
          }
        />
      );
    }
    const { firstLayout } = await renderAsync(<ConditionalLayoutsDemo />);

    expect(firstLayout.findToolsToggle()).toBeTruthy();
    expect(firstLayout.findToolsToggle().getElement()).toHaveAttribute('aria-expanded', 'false');

    firstLayout.findToolsToggle().click();
    await waitFor(() => expect(firstLayout.findToolsToggle().getElement()).toHaveAttribute('aria-expanded', 'true'));

    createWrapper().find('[data-testid="hide-second-layout"]')!.click();
    await waitFor(() => expect(firstLayout.findToolsToggle()).toBeFalsy());

    createWrapper().find('[data-testid="show-second-layout"]')!.click();
    await waitFor(() => expect(firstLayout.findToolsToggle()).toBeTruthy());
    expect(firstLayout.findToolsToggle().getElement()).toHaveAttribute('aria-expanded', 'false');
  });

  test('merges split panel from two instances', async () => {
    const { firstLayout, secondLayout } = await renderAsync(
      <AppLayout
        {...defaultAppLayoutProps}
        data-testid="first"
        toolsHide={true}
        splitPanel={<SplitPanel header="Testing">Dummy content</SplitPanel>}
        content={<AppLayout navigationHide={true} data-testid="second" />}
      />
    );
    expect(firstLayout.findSplitPanel()).toBeTruthy();
    expect(secondLayout.findSplitPanel()).toBeFalsy();
    expect(firstLayout.findSplitPanelOpenButton()).toBeTruthy();
    expect(secondLayout.findSplitPanelOpenButton()).toBeFalsy();
    expect(firstLayout.findSplitPanel()!.findOpenPanelBottom()).toBeFalsy();

    firstLayout.findSplitPanelOpenButton()!.click();
    expect(firstLayout.findSplitPanel()!.findOpenPanelBottom()).toBeTruthy();
  });

  test('builds drawer trigger icons from markup', async () => {
    const drawerWithForeignIcon = {
      ...testDrawer,
      trigger: { iconSvg: createForeignReactElement('span'), iconSvgMarkup: '<rect data-testid="icon-from-markup" />' },
    } as unknown as AppLayoutProps.Drawer;

    const { firstLayout } = await renderAsync(
      <AppLayout
        {...defaultAppLayoutProps}
        data-testid="first"
        toolsHide={true}
        content={
          <AppLayout
            {...defaultAppLayoutProps}
            data-testid="second"
            navigationHide={true}
            drawers={[drawerWithForeignIcon]}
          />
        }
      />
    );

    const trigger = firstLayout.findDrawerTriggerById('security')!;
    expect(trigger.find('[data-testid="icon-from-markup"]')).toBeTruthy();
  });

  test('builds drawer trigger icons from a container rendered by the layout that owns the drawer', async () => {
    const iconSvgContainer = document.createElement('span');
    iconSvgContainer.innerHTML = '<svg data-testid="icon-from-container" viewBox="0 0 16 16"><path d="M0 0" /></svg>';
    const drawerWithForeignIcon = {
      ...testDrawer,
      trigger: { iconSvg: createForeignReactElement('svg'), iconSvgContainer },
    } as unknown as AppLayoutProps.Drawer;

    const { firstLayout } = await renderAsync(
      <AppLayout
        {...defaultAppLayoutProps}
        data-testid="first"
        toolsHide={true}
        drawers={[drawerWithForeignIcon]}
        content={<AppLayout {...defaultAppLayoutProps} data-testid="second" navigationHide={true} toolsHide={true} />}
      />
    );

    const icon = firstLayout.findDrawerTriggerById('security')!.find('svg')!.getElement();
    expect(icon.getAttribute('data-testid')).toBe('icon-from-container');
    expect(icon.getAttribute('viewBox')).toBe('0 0 16 16');
    expect(icon.innerHTML).toBe('<path d="M0 0"></path>');
  });

  test('hands over the container with the rendered public drawer trigger icon', async () => {
    const { firstLayout } = await renderAsync(
      <AppLayout
        {...defaultAppLayoutProps}
        data-testid="first"
        toolsHide={true}
        content={
          <AppLayout
            {...defaultAppLayoutProps}
            data-testid="second"
            navigationHide={true}
            drawers={[{ ...testDrawer, trigger: { iconSvg: <svg data-testid="public-icon" /> } }]}
          />
        }
      />
    );

    expect(firstLayout.findDrawerTriggerById('security')!.find('[data-testid="public-icon"]')).toBeTruthy();
    const { registrations } = awsuiPluginsInternal.appLayoutWidget.getStateForTesting();
    const handedOverDrawers = registrations
      .map(registration => (registration.props as SharedProps).drawers)
      .find(Boolean);
    const container = (handedOverDrawers![0].trigger as { iconSvgContainer: HTMLElement }).iconSvgContainer;
    expect(container.innerHTML).toBe('<svg data-testid="public-icon"></svg>');
  });

  test('builds runtime drawer trigger icons from markup', async () => {
    const iconSvg = '<rect data-testid="runtime-icon" />';
    awsuiPlugins.appLayout.registerDrawer({
      id: 'runtime-drawer',
      ariaLabels: {},
      trigger: { iconSvg },
      mountContent: container => (container.textContent = 'runtime drawer content'),
      unmountContent: () => {},
    });

    const { firstLayout } = await renderAsync(
      <AppLayout
        {...defaultAppLayoutProps}
        data-testid="first"
        toolsHide={true}
        content={
          <AppLayout
            {...defaultAppLayoutProps}
            // Only the secondary layout subscribes to runtime drawers and hands them to the primary one
            {...{ __disableRuntimeDrawers: false }}
            data-testid="second"
            navigationHide={true}
            toolsHide={true}
          />
        }
      />
    );

    // Runtime drawers are delivered to the secondary layout and then handed over to the primary one asynchronously
    await waitFor(() => expect(firstLayout.findDrawerTriggerById('runtime-drawer')).toBeTruthy());
    expect(firstLayout.findDrawerTriggerById('runtime-drawer')!.find('[data-testid="runtime-icon"]')).toBeTruthy();

    const { registrations } = awsuiPluginsInternal.appLayoutWidget.getStateForTesting();
    const handedOverDrawers = registrations
      .map(registration => (registration.props as SharedProps).drawers)
      .find(Boolean);
    expect(handedOverDrawers![0].trigger).toEqual({ iconSvg: expect.anything(), iconSvgMarkup: iconSvg });
  });

  test('merges props across multiple react roots', async () => {
    render(<AppLayout {...defaultAppLayoutProps} data-testid="first" navigation="testing nav" toolsHide={true} />);
    render(<AppLayout {...defaultAppLayoutProps} data-testid="second" navigationHide={true} />);

    await delay();

    const firstLayout = createWrapper().find('[data-testid="first"]')!.findAppLayout()!;
    const secondLayout = createWrapper().find('[data-testid="second"]')!.findAppLayout()!;
    expect(firstLayout.findNavigationToggle()).toBeTruthy();
    expect(secondLayout.findNavigationToggle()).toBeFalsy();
  });

  test('merges props from multiple instances', async () => {
    render(
      <AppLayout
        {...defaultAppLayoutProps}
        data-testid="first"
        navigation="testing nav"
        toolsHide={true}
        content={
          <AppLayout
            {...defaultAppLayoutProps}
            data-testid="second"
            navigationHide={true}
            tools="testing tools"
            content={
              <AppLayout
                {...defaultAppLayoutProps}
                data-testid="third"
                navigationHide={true}
                toolsHide={true}
                splitPanel={<SplitPanel header="Testing">Dummy content</SplitPanel>}
              />
            }
          />
        }
      />
    );
    await delay();

    const firstLayout = createWrapper().find('[data-testid="first"]')!.findAppLayout()!;
    const thirdLayout = createWrapper().find('[data-testid="third"]')!.findAppLayout()!;
    expect(findToolbar(thirdLayout)).toBeFalsy();
    expect(findAllToolbars()).toHaveLength(1);
    expect(firstLayout.findNavigationToggle()).toBeTruthy();
    expect(firstLayout.findToolsToggle()).toBeTruthy();
    expect(firstLayout.findSplitPanelOpenButton()).toBeTruthy();
  });

  test('allows manual deduplication control', async () => {
    render(
      <AppLayout
        {...defaultAppLayoutProps}
        {...{ __forceDeduplicationType: 'primary' }}
        data-testid="first"
        navigationHide={true}
        toolsHide={true}
        content={
          <AppLayout
            {...defaultAppLayoutProps}
            {...{ __forceDeduplicationType: 'secondary' }}
            data-testid="second"
            navigation="testing nav"
          />
        }
      />
    );
    await delay();

    const firstLayout = createWrapper().find('[data-testid="first"]')!.findAppLayout()!;
    const secondLayout = createWrapper().find('[data-testid="second"]')!.findAppLayout()!;
    expect(findToolbar(firstLayout)).toBeTruthy();
    expect(findToolbar(secondLayout)).toBeFalsy();
    expect(findAllToolbars()).toHaveLength(1);
    expect(firstLayout.findNavigationToggle()).toBeTruthy();
    expect(secondLayout.findNavigationToggle()).toBeFalsy();
  });

  test('allows conditional suspended state', async () => {
    function ConditionalLayout() {
      const [suspended, setSuspended] = useState(false);

      return (
        <>
          <button data-testid="toggle-suspended" onClick={() => setSuspended(!suspended)}>
            Toggle suspended
          </button>
          <AppLayout
            {...defaultAppLayoutProps}
            {...{ __forceDeduplicationType: suspended ? 'suspended' : undefined }}
            data-testid="second"
            tools="tools for test"
          />
        </>
      );
    }
    const { firstLayout } = await renderAsync(
      <AppLayout
        {...defaultAppLayoutProps}
        data-testid="first"
        navigationHide={true}
        toolsHide={true}
        content={<ConditionalLayout />}
      />
    );

    expect(firstLayout.findToolsToggle()).toBeTruthy();
    expect(firstLayout.findToolsToggle().getElement()).toHaveAttribute('aria-expanded', 'false');

    firstLayout.findToolsToggle().click();
    await waitFor(() => expect(firstLayout.findToolsToggle().getElement()).toHaveAttribute('aria-expanded', 'true'));

    createWrapper().find('[data-testid="toggle-suspended"]')!.click();
    await waitFor(() => expect(firstLayout.findToolsToggle()).toBeFalsy());

    createWrapper().find('[data-testid="toggle-suspended"]')!.click();
    await waitFor(() => expect(firstLayout.findToolsToggle()).toBeTruthy());
    expect(firstLayout.findToolsToggle().getElement()).toHaveAttribute('aria-expanded', 'true');
  });

  test('should ignore layout with deduplication disabled', async () => {
    render(
      <AppLayout
        {...defaultAppLayoutProps}
        data-testid="first"
        navigationHide={true}
        toolsHide={true}
        content={
          <>
            <AppLayout {...defaultAppLayoutProps} data-testid="second" navigation="deduplicated nav" />
            <AppLayout
              {...{ __forceDeduplicationType: 'off' }}
              {...defaultAppLayoutProps}
              data-testid="third"
              navigation="other nav"
            />
          </>
        }
      />
    );
    await delay();

    const firstLayout = createWrapper().find('[data-testid="first"]')!.findAppLayout()!;
    const secondLayout = createWrapper().find('[data-testid="second"]')!.findAppLayout()!;
    const thirdLayout = createWrapper().find('[data-testid="third"]')!.findAppLayout()!;
    expect(findToolbar(firstLayout)).toBeTruthy();
    expect(findToolbar(secondLayout)).toBeFalsy();
    expect(findToolbar(thirdLayout)).toBeTruthy();
    expect(findAllToolbars()).toHaveLength(2);
    expect(firstLayout.findNavigationToggle()).toBeTruthy();
    expect(secondLayout.findNavigationToggle()).toBeFalsy();
    expect(thirdLayout.findNavigationToggle()).toBeTruthy();
  });

  describe('warnings', () => {
    beforeEach(() => {
      jest.spyOn(console, 'warn').mockImplementation();
    });
    afterEach(() => {
      clearMessageCache();
      jest.restoreAllMocks();
    });

    test('ignores duplicate properties and prints a warning', async () => {
      const { firstLayout, secondLayout } = await renderAsync(
        <AppLayout
          {...defaultAppLayoutProps}
          data-testid="first"
          navigation="first navigation"
          toolsHide={true}
          content={<AppLayout {...defaultAppLayoutProps} data-testid="second" navigation="second navigation" />}
        />
      );
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining('Another app layout instance on this page already defines navigation property')
      );
      expect(firstLayout.findOpenNavigationPanel()).toBeFalsy();
      expect(secondLayout.findOpenNavigationPanel()).toBeFalsy();
      firstLayout.findNavigationToggle().click();
      expect(firstLayout.findOpenNavigationPanel()).toBeTruthy();
      expect(secondLayout.findOpenNavigationPanel()).toBeFalsy();
    });

    test('deduplicates tools and drawers in a single entity', async () => {
      const { firstLayout } = await renderAsync(
        <AppLayout
          {...defaultAppLayoutProps}
          data-testid="first"
          tools="second tools"
          content={<AppLayout {...defaultAppLayoutProps} data-testid="second" drawers={[testDrawer]} />}
        />
      );
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining('Another app layout instance on this page already defines tools or drawers property')
      );
      expect(firstLayout.findDrawersTriggers()).toHaveLength(0);
      expect(firstLayout.findOpenToolsPanel()).toBeFalsy();

      firstLayout.findToolsToggle().click();
      expect(firstLayout.findOpenToolsPanel()).toBeTruthy();
    });
  });

  describe('metrics', () => {
    let sendPanoramaMetricSpy: jest.SpyInstance;
    beforeEach(() => {
      sendPanoramaMetricSpy = jest.spyOn(metrics, 'sendOpsMetricObject').mockImplementation(() => {});
    });

    test('reports no metrics when a single app layout used', async () => {
      render(<AppLayout {...defaultAppLayoutProps} data-testid="first" content={<div>nothing</div>} />);
      await delay();
      expect(sendPanoramaMetricSpy).toHaveBeenCalledTimes(0);
    });

    test('reports the metric if multiple layouts used', async () => {
      await renderAsync(
        <AppLayout
          {...defaultAppLayoutProps}
          data-testid="first"
          content={<AppLayout {...defaultAppLayoutProps} data-testid="second" drawers={[testDrawer]} />}
        />
      );
      expect(sendPanoramaMetricSpy).toHaveBeenCalledWith('awsui-multi-layout-usage-primary', { instancesCount: 1 });
    });

    test('reports the metric if the second layout added asynchronously', async () => {
      function ConditionalLayout() {
        const [rendered, setRendered] = useState(false);

        return (
          <>
            <button data-testid="toggle-second" onClick={() => setRendered(!rendered)}>
              Toggle second layout
            </button>
            {rendered && <AppLayout {...defaultAppLayoutProps} data-testid="second" />}
          </>
        );
      }
      render(<AppLayout {...defaultAppLayoutProps} data-testid="first" content={<ConditionalLayout />} />);
      await delay();
      expect(sendPanoramaMetricSpy).toHaveBeenCalledTimes(0);
      createWrapper().find('[data-testid="toggle-second"]')!.click();
      await waitFor(() => {
        expect(sendPanoramaMetricSpy).toHaveBeenCalledTimes(1);
        expect(sendPanoramaMetricSpy).toHaveBeenCalledWith('awsui-multi-layout-usage-primary', { instancesCount: 1 });
      });
    });

    test('supports multiple nested instances', async () => {
      await renderAsync(
        <AppLayout
          {...defaultAppLayoutProps}
          data-testid="first"
          content={
            <AppLayout
              {...defaultAppLayoutProps}
              data-testid="second"
              content={<AppLayout {...defaultAppLayoutProps} data-testid="third" />}
            />
          }
        />
      );
      expect(sendPanoramaMetricSpy).toHaveBeenCalledWith('awsui-multi-layout-usage-primary', { instancesCount: 2 });
    });

    test('reports suspended state', async () => {
      function SuspendedLayoutDemo() {
        const [suspended, setSuspended] = useState(false);
        return (
          <AppLayout
            {...defaultAppLayoutProps}
            data-testid="first"
            content={
              <>
                <button data-testid="toggle-suspended" onClick={() => setSuspended(!suspended)}>
                  Toggle
                </button>
                <AppLayout
                  {...defaultAppLayoutProps}
                  {...{ __forceDeduplicationType: suspended ? 'suspended' : undefined }}
                  data-testid="second"
                />
              </>
            }
          />
        );
      }
      await renderAsync(<SuspendedLayoutDemo />);
      expect(sendPanoramaMetricSpy).toHaveBeenCalledWith('awsui-multi-layout-usage-primary', { instancesCount: 1 });
      expect(sendPanoramaMetricSpy).not.toHaveBeenCalledWith('awsui-multi-layout-usage-suspended', {});

      createWrapper().find('[data-testid="toggle-suspended"]')!.click();
      await waitFor(() => {
        expect(sendPanoramaMetricSpy).toHaveBeenCalledWith('awsui-multi-layout-usage-suspended', {});
      });
    });
  });
});
