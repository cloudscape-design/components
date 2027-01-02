// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { render } from '@testing-library/react';

import { isThemeActive } from '@cloudscape-design/component-toolkit/internal';
import { setGlobalFlag } from '@cloudscape-design/component-toolkit/internal/testing';

import AppLayout from '../../../lib/components/app-layout';
import {
  BeforeMainSlotSkeleton,
  ToolbarSkeleton,
} from '../../../lib/components/app-layout/visual-refresh-toolbar/skeleton/skeleton-parts';
import AppLayoutToolbar from '../../../lib/components/app-layout-toolbar';
import BreadcrumbGroup from '../../../lib/components/breadcrumb-group';
import { getFunnelKeySelector } from '../../../lib/components/internal/analytics/selectors';
import customCssProps from '../../../lib/components/internal/generated/custom-css-properties';
import { getIconHTML } from '../../icon/__tests__/utils';
import { describeEachAppLayout, renderComponent } from './utils';

import testutilStyles from '../../../lib/components/app-layout/test-classes/styles.selectors.js';
import navStyles from '../../../lib/components/app-layout/visual-refresh-toolbar/navigation/styles.selectors.js';
import skeletonStyles from '../../../lib/components/app-layout/visual-refresh-toolbar/skeleton/styles.selectors.js';
import toolbarStyles from '../../../lib/components/app-layout/visual-refresh-toolbar/toolbar/styles.selectors.js';

let widgetMockEnabled = false;
function createWidgetizedComponentMock(Implementation: React.ComponentType, Skeleton: React.ComponentType) {
  return () => {
    return function Widgetized(props: any) {
      if (!widgetMockEnabled) {
        return <Implementation {...props} />;
      }
      if (Skeleton) {
        return <Skeleton {...props} />;
      }
      return null;
    };
  };
}

jest.mock('../../../lib/components/internal/widgets', () => ({
  createWidgetizedComponent: createWidgetizedComponentMock,
}));

jest.mock('@cloudscape-design/component-toolkit/internal', () => ({
  ...jest.requireActual('@cloudscape-design/component-toolkit/internal'),
  isThemeActive: jest.fn().mockReturnValue(false),
}));

afterEach(() => {
  (isThemeActive as jest.Mock).mockReturnValue(false);
});

describeEachAppLayout({ themes: ['refresh-toolbar'] }, () => {
  it('renders complete component by default', () => {
    const { wrapper } = renderComponent(
      <AppLayout
        navigation="test nav"
        notifications="test notifications"
        breadcrumbs={<BreadcrumbGroup items={[{ text: 'Home', href: '' }]} />}
        tools="test tools"
      />
    );
    expect(wrapper.findToolbar()).toBeTruthy();
    expect(wrapper.findNavigation()).toBeTruthy();
    expect(wrapper.findBreadcrumbs()).toBeTruthy();
    expect(wrapper.find(getFunnelKeySelector('funnel-name'))).toBeTruthy();
    expect(wrapper.findNotifications()).toBeTruthy();
    expect(wrapper.findTools()).toBeTruthy();
    expect(wrapper.findContentRegion()).toBeTruthy();
  });

  describe('in loading state', () => {
    beforeEach(() => {
      widgetMockEnabled = true;
    });
    afterEach(() => {
      widgetMockEnabled = false;
    });

    it('renders the menu icon on the navigation toggle', () => {
      const { wrapper } = renderComponent(<AppLayout navigation="test nav" />);
      expect(wrapper.findNavigationToggle()!.findIcon()!.getElement()).toContainHTML(getIconHTML('menu'));
    });

    it('renders the side-bar icon on the navigation toggle in One Theme', () => {
      (isThemeActive as jest.Mock).mockReturnValue(true);
      const { wrapper } = renderComponent(<AppLayout navigation="test nav" />);
      expect(wrapper.findNavigationToggle()!.findIcon()!.getElement()).toContainHTML(getIconHTML('side-bar'));
    });

    it('renders skeleton parts only', () => {
      const { wrapper } = renderComponent(
        <AppLayout
          navigation="test nav"
          notifications="test notifications"
          breadcrumbs={<BreadcrumbGroup items={[{ text: 'Home', href: '' }]} />}
          tools="test tools"
        />
      );
      expect(wrapper.findToolbar()).toBeTruthy(); // Needed for SSR
      expect(wrapper.findNavigation()).toBeFalsy();
      expect(wrapper.findBreadcrumbs()).toBeTruthy(); // Needed for SSR
      expect(wrapper.find(getFunnelKeySelector('funnel-name'))).toBeTruthy();
      expect(wrapper.findNotifications()).toBeFalsy();
      expect(wrapper.findTools()).toBeFalsy();
      expect(wrapper.findContentRegion()).toBeTruthy();
      expect(wrapper.getElement()).toHaveStyle({ blockSize: `calc(100vh - 0px)` });
    });

    it('the navigationOpen state can be controlled', () => {
      const noop = () => {};
      const { wrapper, rerender } = renderComponent(
        <AppLayout navigation="test nav" navigationOpen={true} onNavigationChange={noop} />
      );
      // cannot use wrapper.findNavigation() because our public test utils resolve to nothing in skeleton state
      expect(wrapper.findByClassName(skeletonStyles.navigation)).toBeTruthy();
      expect(wrapper.findByClassName(skeletonStyles['panel-hidden'])).toBeFalsy();
      rerender(<AppLayout navigation="test nav" navigationOpen={false} onNavigationChange={noop} />);
      expect(wrapper.findByClassName(skeletonStyles.navigation)).toBeTruthy();
      expect(wrapper.findByClassName(skeletonStyles['panel-hidden'])).toBeTruthy();
      rerender(<AppLayout navigation="test nav" navigationOpen={true} onNavigationChange={noop} />);
      expect(wrapper.findByClassName(skeletonStyles.navigation)).toBeTruthy();
      expect(wrapper.findByClassName(skeletonStyles['panel-hidden'])).toBeFalsy();
    });

    it('reserves space for the open navigation when the navigation trigger is hidden', () => {
      const noop = () => {};
      const { wrapper, rerender } = renderComponent(
        <AppLayoutToolbar
          navigation="test nav"
          navigationTriggerHide={true}
          navigationOpen={true}
          onNavigationChange={noop}
          breadcrumbs="dummy"
        />
      );
      expect(wrapper.findNavigationToggle()).toBeFalsy();
      expect(wrapper.findByClassName(skeletonStyles.navigation)).toBeTruthy();
      expect(wrapper.findByClassName(skeletonStyles['panel-hidden'])).toBeFalsy();
      rerender(
        <AppLayoutToolbar
          navigation="test nav"
          navigationTriggerHide={true}
          navigationOpen={false}
          onNavigationChange={noop}
          breadcrumbs="dummy"
        />
      );
      expect(wrapper.findByClassName(skeletonStyles['panel-hidden'])).toBeTruthy();
    });

    it.each([false, true])(
      'reserves space for the collapsed navigation when navigationTriggerHide=%s',
      navigationTriggerHide => {
        const { wrapper } = renderComponent(
          <AppLayoutToolbar
            navigation="test nav"
            navigationTriggerHide={navigationTriggerHide}
            navigationCloseBehavior="collapse"
            navigationCollapsedWidth={80}
            navigationOpen={false}
            onNavigationChange={() => {}}
            breadcrumbs="dummy"
          />
        );
        expect(wrapper.findByClassName(skeletonStyles['navigation-collapsed'])).toBeTruthy();
        expect(wrapper.findByClassName(navStyles['is-navigation-collapsed'])).toBeTruthy();
        expect(wrapper.findByClassName(skeletonStyles['panel-hidden'])).toBeFalsy();
        expect(wrapper.getElement().style.getPropertyValue(customCssProps.navigationCollapsedWidth)).toBe('80px');
      }
    );

    it('reserves space for the open navigation in a secondary layout', () => {
      const { wrapper } = renderComponent(
        <AppLayout
          {...{ __forceDeduplicationType: 'secondary' }}
          navigation="test nav"
          navigationOpen={true}
          onNavigationChange={() => {}}
        />
      );
      expect(wrapper.findByClassName(skeletonStyles['toolbar-container'])).toBeFalsy();
      expect(wrapper.findByClassName(skeletonStyles.navigation)).toBeTruthy();
      expect(wrapper.findByClassName(skeletonStyles['panel-hidden'])).toBeFalsy();
    });

    it('toolbar can render conditionally', () => {
      const { wrapper, rerender } = renderComponent(<AppLayout navigationHide={true} toolsHide={true} />);
      // cannot use wrapper.findToolbar() because our public test utils resolve to nothing in skeleton state
      expect(wrapper.findByClassName(skeletonStyles['toolbar-container'])).toBeFalsy();
      rerender(<AppLayout navigationHide={false} toolsHide={false} breadcrumbs="dummy" />);
      expect(wrapper.findByClassName(skeletonStyles['toolbar-container'])).toBeTruthy();
      rerender(<AppLayout navigationHide={true} toolsHide={true} />);
      expect(wrapper.findByClassName(skeletonStyles['toolbar-container'])).toBeFalsy();
    });

    it('renders navigation trigger in skeleton', () => {
      const { wrapper } = renderComponent(<AppLayout navigation="test nav" />);
      expect(wrapper.findNavigationToggle()).toBeTruthy();
    });

    it('skeleton toolbar has correct classes for SSR compatibility', () => {
      const { wrapper } = renderComponent(<AppLayout breadcrumbs="test breadcrumbs" />);
      const toolbarContainer = wrapper.findByClassName(skeletonStyles['toolbar-container']);
      expect(toolbarContainer).toBeTruthy();
      expect(toolbarContainer!.getElement()).toHaveClass(toolbarStyles['universal-toolbar']);
      expect(toolbarContainer!.getElement()).toHaveClass(testutilStyles.toolbar);
    });

    describe('with appLayoutHideToolbar flag', () => {
      afterEach(() => setGlobalFlag('appLayoutHideToolbar', undefined));

      it('renders a visible skeleton toolbar when the flag is not set', () => {
        const { wrapper } = renderComponent(<AppLayout navigation="test nav" breadcrumbs="test breadcrumbs" />);
        const toolbar = wrapper.findByClassName(skeletonStyles['toolbar-container'])!.getElement();
        expect(toolbar).not.toHaveClass(toolbarStyles['toolbar-hidden']);
        expect(wrapper.findByClassName(skeletonStyles['hidden-toolbar-border'])).toBeNull();
      });

      it('keeps the skeleton toolbar mounted but hidden when the flag is set', () => {
        setGlobalFlag('appLayoutHideToolbar', true);
        const { wrapper } = renderComponent(
          <AppLayout navigation="test nav" breadcrumbs={<BreadcrumbGroup items={[{ text: 'Home', href: '' }]} />} />
        );
        const toolbar = wrapper.findByClassName(skeletonStyles['toolbar-container'])!.getElement();
        expect(toolbar).toHaveClass(toolbarStyles['toolbar-hidden']);
        // breadcrumbs and toggles still render inside, needed for SSR and breadcrumbs reporting
        expect(toolbar).toContainElement(wrapper.findBreadcrumbs()!.getElement());
        expect(toolbar).toContainElement(wrapper.findNavigationToggle()!.getElement());
        // the content area keeps a top border in place of the hidden toolbar
        expect(toolbar.nextElementSibling).toHaveClass(skeletonStyles['hidden-toolbar-border']);
      });
    });
  });
});

describe('ToolbarSkeleton', () => {
  const appLayoutInternals = { breadcrumbs: <div>test breadcrumbs</div> } as any;

  afterEach(() => setGlobalFlag('appLayoutHideToolbar', undefined));

  function findToolbar(container: HTMLElement) {
    return container.querySelector(`.${skeletonStyles['toolbar-container']}`)!;
  }

  it('is visible by default', () => {
    const { container } = render(<ToolbarSkeleton appLayoutInternals={appLayoutInternals} toolbarProps={{}} />);
    expect(findToolbar(container)).not.toHaveClass(toolbarStyles['toolbar-hidden']);
    expect(container.querySelector(`.${skeletonStyles['hidden-toolbar-border']}`)).toBeNull();
  });

  it('is hidden but keeps its content when the appLayoutHideToolbar flag is set', () => {
    setGlobalFlag('appLayoutHideToolbar', true);
    const { container } = render(<ToolbarSkeleton appLayoutInternals={appLayoutInternals} toolbarProps={{}} />);
    expect(findToolbar(container)).toHaveClass(toolbarStyles['toolbar-hidden']);
    expect(findToolbar(container)).toHaveTextContent('test breadcrumbs');
    expect(findToolbar(container).nextElementSibling).toHaveClass(skeletonStyles['hidden-toolbar-border']);
  });
});

// The full app layout does not provide `toolbarProps.navigationCollapsible` while the widget is still loading.
// These render the skeleton part directly to cover the case where it is set.
describe('BeforeMainSlotSkeleton navigation', () => {
  const appLayoutProps = { navigation: <div>nav content</div> } as any;

  function renderSkeleton(toolbarProps: any) {
    const { container } = render(
      <BeforeMainSlotSkeleton toolbarProps={toolbarProps} appLayoutProps={appLayoutProps} appLayoutState={{} as any} />
    );
    return container;
  }

  it('shows the collapsed rail when closed with collapse behavior', () => {
    const container = renderSkeleton({ hasNavigation: true, navigationOpen: false, navigationCollapsible: true });
    expect(container.querySelector(`.${skeletonStyles['navigation-collapsed']}`)).toBeTruthy();
    expect(container.querySelector(`.${skeletonStyles['panel-hidden']}`)).toBeFalsy();
    expect(container.querySelector(`.${navStyles['is-navigation-collapsed']}`)).toBeTruthy();
  });

  it('hides the panel when closed without collapse behavior', () => {
    const container = renderSkeleton({ hasNavigation: true, navigationOpen: false, navigationCollapsible: false });
    expect(container.querySelector(`.${skeletonStyles['panel-hidden']}`)).toBeTruthy();
    expect(container.querySelector(`.${skeletonStyles['navigation-collapsed']}`)).toBeFalsy();
    expect(container.querySelector(`.${navStyles['is-navigation-collapsed']}`)).toBeFalsy();
  });

  it('does not apply collapsed rail classes when the navigation is open', () => {
    const container = renderSkeleton({ hasNavigation: true, navigationOpen: true, navigationCollapsible: true });
    expect(container.querySelector(`.${skeletonStyles['navigation-collapsed']}`)).toBeFalsy();
    expect(container.querySelector(`.${navStyles['is-navigation-collapsed']}`)).toBeFalsy();
    expect(container.querySelector(`.${navStyles['is-navigation-open']}`)).toBeTruthy();
  });
});
