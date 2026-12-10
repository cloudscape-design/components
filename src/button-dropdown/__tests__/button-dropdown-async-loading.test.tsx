// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { act, cleanup, render, waitFor } from '@testing-library/react';

import { warnOnce } from '@cloudscape-design/component-toolkit/internal';

import ButtonDropdown, { ButtonDropdownProps } from '../../../lib/components/button-dropdown';
import { calculatePosition } from '../../../lib/components/dropdown/dropdown-fit-handler';
import { KeyCode } from '../../../lib/components/internal/keycode';
import createWrapper from '../../../lib/components/test-utils/dom';
import { createDropdownGeometry } from '../../__tests__/dropdown-geometry-model';
import { createScrollModel } from '../../__tests__/scroll-model';

import dropdownStyles from '../../../lib/components/dropdown/styles.selectors.js';
import dropdownFooterStyles from '../../../lib/components/internal/components/dropdown-footer/styles.selectors.js';

jest.mock('@cloudscape-design/component-toolkit/internal', () => ({
  ...jest.requireActual('@cloudscape-design/component-toolkit/internal'),
  warnOnce: jest.fn(),
}));

jest.mock('../../../lib/components/dropdown/dropdown-fit-handler', () => {
  const originalModule = jest.requireActual('../../../lib/components/dropdown/dropdown-fit-handler');
  return { ...originalModule, calculatePosition: jest.fn(originalModule.calculatePosition) };
});

const items: ButtonDropdownProps.Items = [
  { id: 'i1', text: 'Cut' },
  { id: 'i2', text: 'Copy' },
  { id: 'i3', text: 'Paste' },
];

function renderDropdown(props: Partial<ButtonDropdownProps> = {}) {
  const result = render(
    <ButtonDropdown items={items} {...props}>
      Actions
    </ButtonDropdown>
  );
  const wrapper = createWrapper(result.container).findButtonDropdown()!;
  return { ...result, wrapper };
}

beforeEach(() => {
  jest.mocked(warnOnce).mockClear();
});

describe('ButtonDropdown async loading', () => {
  test('fires onLoadItems with empty filteringText when the dropdown opens', () => {
    const onLoadItems = jest.fn();
    const { wrapper } = renderDropdown({
      filteringType: 'manual',
      onLoadItems: event => onLoadItems(event.detail),
    });
    wrapper.openDropdown();
    expect(onLoadItems).toHaveBeenCalledWith({ filteringText: '', firstPage: true, samePage: false });
  });

  test('fires onLoadItems on open when the handler is attached after an earlier open without it', () => {
    const onLoadItems = jest.fn();
    const { wrapper, rerender } = renderDropdown({ filteringType: 'manual' });
    wrapper.openDropdown();
    wrapper.openDropdown();
    rerender(
      <ButtonDropdown items={items} filteringType="manual" onLoadItems={event => onLoadItems(event.detail)}>
        Actions
      </ButtonDropdown>
    );
    wrapper.openDropdown();
    expect(onLoadItems).toHaveBeenCalledWith({ filteringText: '', firstPage: true, samePage: false });
  });

  test('fires onLoadItems with firstPage=true when filteringText changes', async () => {
    const onLoadItems = jest.fn();
    const { wrapper } = renderDropdown({
      filteringType: 'manual',
      onLoadItems: event => onLoadItems(event.detail),
    });
    wrapper.openDropdown();
    onLoadItems.mockClear();
    wrapper.findFilteringInput()!.setInputValue('test');
    await waitFor(() =>
      expect(onLoadItems).toHaveBeenCalledWith({ filteringText: 'test', firstPage: true, samePage: false })
    );
  });

  test('does not fire onLoadItems again when filteringText has not changed', () => {
    const onLoadItems = jest.fn();
    const { wrapper } = renderDropdown({
      filteringType: 'manual',
      onLoadItems: event => onLoadItems(event.detail),
    });
    wrapper.openDropdown();
    const callCount = onLoadItems.mock.calls.length;
    // Simulate a re-render without changing the text — no extra call expected.
    wrapper.openDropdown();
    expect(onLoadItems).toHaveBeenCalledTimes(callCount);
  });

  test('fires onLoadItems with samePage=true when the recovery button is clicked', () => {
    const onLoadItems = jest.fn();
    const { wrapper } = renderDropdown({
      filteringType: 'manual',
      asyncLoadingProps: {
        statusType: 'error',
        errorText: () => 'Error fetching items',
        recoveryText: 'Retry',
      },
      onLoadItems: event => onLoadItems(event.detail),
    });
    wrapper.openDropdown();
    onLoadItems.mockClear();
    const recoveryButton = wrapper.findErrorRecoveryButton()!;
    expect(recoveryButton).not.toBeNull();
    recoveryButton.click();
    expect(onLoadItems).toHaveBeenCalledWith({ filteringText: '', firstPage: false, samePage: true });
  });

  test('requests the next page when the dropdown opens with statusType "pending" and the list does not fill it', () => {
    const onLoadItems = jest.fn();
    const { wrapper } = renderDropdown({
      asyncLoadingProps: { statusType: 'pending' },
      onLoadItems: event => onLoadItems(event.detail),
    });
    wrapper.openDropdown();
    // In addition to the first-page request fired on open, the list reports it is not scrollable yet.
    expect(onLoadItems).toHaveBeenCalledWith({ filteringText: '', firstPage: false, samePage: false });
  });

  test('does not request the next page on open when statusType is "finished"', () => {
    const onLoadItems = jest.fn();
    const { wrapper } = renderDropdown({
      asyncLoadingProps: { statusType: 'finished' },
      onLoadItems: event => onLoadItems(event.detail),
    });
    wrapper.openDropdown();
    expect(onLoadItems).toHaveBeenCalledTimes(1);
    expect(onLoadItems).toHaveBeenCalledWith({ filteringText: '', firstPage: true, samePage: false });
  });

  test('does not apply client-side filtering when filteringType is "manual"', () => {
    const { wrapper } = renderDropdown({
      filteringType: 'manual',
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    wrapper.findFilteringInput()!.setInputValue('zzz');
    // All provided items remain visible — consumer is responsible for filtering.
    expect(wrapper.findItems()).toHaveLength(items.length);
  });

  test('applies client-side filtering when filteringType is "auto"', () => {
    const { wrapper } = renderDropdown({
      filteringType: 'auto',
    });
    wrapper.openDropdown();
    wrapper.findFilteringInput()!.setInputValue('Cut');
    expect(wrapper.findItems()).toHaveLength(1);
    expect(wrapper.findItems()[0].getElement()).toHaveTextContent('Cut');
  });

  test('warns if recoveryText is provided without onLoadItems', () => {
    renderDropdown({
      asyncLoadingProps: {
        statusType: 'error',
        errorText: () => 'Error',
        recoveryText: 'Retry',
      },
    });
    expect(warnOnce).toHaveBeenCalledWith(
      'ButtonDropdown',
      '`onLoadItems` must be provided for `recoveryText` to be displayed.'
    );
  });

  describe('recovery button keyboard access', () => {
    const errorProps: Partial<ButtonDropdownProps> = {
      asyncLoadingProps: { statusType: 'error', errorText: () => 'Error fetching items', recoveryText: 'Retry' },
    };

    test('Tab does not close the dropdown while the recovery button is shown', () => {
      const { wrapper } = renderDropdown({ ...errorProps, onLoadItems: () => {} });
      wrapper.openDropdown();
      wrapper.findHighlightedItem()!.keydown(KeyCode.tab);
      expect(wrapper.findOpenDropdown()).not.toBeNull();
      expect(wrapper.findErrorRecoveryButton()).not.toBeNull();
    });

    test('Tab closes the dropdown in error state when there is no recovery button', () => {
      const { wrapper } = renderDropdown({
        asyncLoadingProps: { statusType: 'error', errorText: () => 'Error fetching items' },
        onLoadItems: () => {},
      });
      wrapper.openDropdown();
      wrapper.findHighlightedItem()!.keydown(KeyCode.tab);
      expect(wrapper.findOpenDropdown()).toBeNull();
    });

    test('Enter on the recovery button retries without activating the highlighted item or closing the dropdown', () => {
      const onLoadItems = jest.fn();
      const onItemClick = jest.fn();
      const { wrapper } = renderDropdown({
        ...errorProps,
        onLoadItems: event => onLoadItems(event.detail),
        onItemClick,
      });
      wrapper.openDropdown();
      onLoadItems.mockClear();
      wrapper.findErrorRecoveryButton()!.keydown(KeyCode.enter);
      expect(onLoadItems).toHaveBeenCalledTimes(1);
      expect(onLoadItems).toHaveBeenCalledWith({ filteringText: '', firstPage: false, samePage: true });
      expect(onItemClick).not.toHaveBeenCalled();
      expect(wrapper.findOpenDropdown()).not.toBeNull();
    });

    test('moves focus to the trigger after the recovery button is activated', () => {
      const { wrapper } = renderDropdown({ ...errorProps, onLoadItems: () => {} });
      wrapper.openDropdown();
      wrapper.findErrorRecoveryButton()!.click();
      expect(document.activeElement).toBe(wrapper.findNativeButton().getElement());
      expect(wrapper.findOpenDropdown()).not.toBeNull();
    });

    test('moves focus to the filter input after the recovery button is activated in filtering mode', () => {
      const { wrapper } = renderDropdown({ ...errorProps, filteringType: 'manual', onLoadItems: () => {} });
      wrapper.openDropdown();
      wrapper.findErrorRecoveryButton()!.click();
      expect(document.activeElement).toBe(wrapper.findFilteringInput()!.findNativeInput().getElement());
      expect(wrapper.findOpenDropdown()).not.toBeNull();
    });
  });
});

describe('ButtonDropdown status display', () => {
  test('shows loading status text when statusType is "loading"', () => {
    const { wrapper } = renderDropdown({
      asyncLoadingProps: {
        statusType: 'loading',
        loadingText: () => 'Loading actions',
      },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    const status = wrapper.findStatusIndicator();
    expect(status).not.toBeNull();
    expect(status!.getElement()).toHaveTextContent('Loading actions');
  });

  test('shows error status text when statusType is "error"', () => {
    const { wrapper } = renderDropdown({
      asyncLoadingProps: {
        statusType: 'error',
        errorText: () => 'Failed to load',
        recoveryText: 'Retry',
      },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    const status = wrapper.findStatusIndicator();
    expect(status).not.toBeNull();
    expect(status!.getElement()).toHaveTextContent('Failed to load');
  });

  test('shows finished text when statusType is "finished" and finishedText provided', () => {
    const { wrapper } = renderDropdown({
      asyncLoadingProps: {
        statusType: 'finished',
        finishedText: () => 'End of results',
      },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    const status = wrapper.findStatusIndicator();
    expect(status).not.toBeNull();
    expect(status!.getElement()).toHaveTextContent('End of results');
  });

  test('renders finished text inside the menu list after the last item, with a divider', () => {
    const { wrapper } = renderDropdown({
      asyncLoadingProps: { statusType: 'finished', finishedText: () => 'End of results' },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    const menu = wrapper.findOpenDropdown()!.find('ul[role="menu"]')!.getElement();
    const status = wrapper.findStatusIndicator()!.getElement();
    // Scrolls together with the items instead of covering the last one.
    expect(menu.lastElementChild!.contains(status)).toBe(true);
    expect(menu.lastElementChild!.previousElementSibling).toBe(wrapper.findItemById('i3')!.getElement());
    // Divider between the last item and the text.
    expect(wrapper.findOpenDropdown()!.findByClassName(dropdownFooterStyles.root)!.getElement()).not.toHaveClass(
      dropdownFooterStyles['no-items']
    );
  });

  test('renders sticky status without the divider when there are no items', () => {
    const { wrapper } = renderDropdown({
      items: [],
      asyncLoadingProps: { statusType: 'loading', loadingText: () => 'Loading actions' },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    expect(wrapper.findOpenDropdown()!.findByClassName(dropdownFooterStyles.root)!.getElement()).toHaveClass(
      dropdownFooterStyles['no-items']
    );
  });

  test('announces the status through a live region, also when there are no items', () => {
    const { wrapper } = renderDropdown({
      items: [],
      asyncLoadingProps: { statusType: 'loading', loadingText: () => 'Loading actions' },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    const liveRegion = wrapper.findOpenDropdown()!.findLiveRegion();
    expect(liveRegion).not.toBeNull();
    expect(liveRegion!.getElement()).toHaveTextContent('Loading actions');
  });

  test('shows empty text when items are empty and statusType is "finished"', () => {
    const { wrapper } = renderDropdown({
      items: [],
      asyncLoadingProps: {
        statusType: 'finished',
        empty: () => 'No actions found',
      },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    const status = wrapper.findStatusIndicator();
    expect(status).not.toBeNull();
    expect(status!.getElement()).toHaveTextContent('No actions found');
  });
  test('does not show empty text when items are empty and statusType is "pending"', () => {
    const { wrapper } = renderDropdown({
      items: [],
      asyncLoadingProps: {
        statusType: 'pending',
        empty: () => 'No actions found',
      },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    expect(wrapper.findStatusIndicator()).toBeNull();
    expect(wrapper.findOpenDropdown()!.getElement()).not.toHaveTextContent('No actions found');
  });

  test('shows empty text when items are empty and statusType is not set', () => {
    const { wrapper } = renderDropdown({
      items: [],
      asyncLoadingProps: { empty: () => 'No actions found' },
    });
    wrapper.openDropdown();
    expect(wrapper.findStatusIndicator()!.getElement()).toHaveTextContent('No actions found');
  });

  test('shows no status indicator when statusType is "finished" with no special text', () => {
    const { wrapper } = renderDropdown({
      asyncLoadingProps: {
        statusType: 'finished',
      },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    expect(wrapper.findStatusIndicator()).toBeNull();
  });

  test('shows noMatch when filteringType="manual" and items are empty due to filtering', () => {
    const { wrapper } = renderDropdown({
      items: [],
      filteringType: 'manual',
      noMatch: <span>No actions match</span>,
      asyncLoadingProps: { statusType: 'finished', empty: () => 'No actions found' },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    wrapper.findFilteringInput()!.setInputValue('xyz');
    const status = wrapper.findStatusIndicator();
    expect(status).not.toBeNull();
    expect(status!.getElement()).toHaveTextContent('No actions match');
  });
});

describe('ButtonDropdown async loading with expandable groups', () => {
  const groupItems: ButtonDropdownProps.Items = [
    { id: 'g1', text: 'Group 1', items: [] as ButtonDropdownProps.Items } as ButtonDropdownProps.ItemGroup,
    { id: 'g2', text: 'Group 2', items: [{ id: 'g2i1', text: 'Action 1' }] } as ButtonDropdownProps.ItemGroup,
  ];

  test('fires onLoadItems with expandedGroupId when an expandable group is opened', () => {
    const onLoadItems = jest.fn();
    const { wrapper } = renderDropdown({
      items: groupItems,
      expandableGroups: true,
      getExpandableItemsAsyncLoadingState: ({ item }) => (item.id === 'g1' ? 'pending' : null),
      onLoadItems: event => onLoadItems(event.detail),
    });
    wrapper.openDropdown();
    onLoadItems.mockClear();
    wrapper.findExpandableCategoryById('g1')!.click();
    expect(onLoadItems).toHaveBeenCalledWith({
      filteringText: '',
      firstPage: true,
      samePage: false,
      expandedGroupId: 'g1',
    });
  });

  test('warns and does not fire onLoadItems when an async group without an id is expanded', () => {
    const onLoadItems = jest.fn();
    const { wrapper } = renderDropdown({
      items: [{ text: 'No id group', items: [] as ButtonDropdownProps.Items } as ButtonDropdownProps.ItemGroup],
      expandableGroups: true,
      getExpandableItemsAsyncLoadingState: () => 'loading',
      onLoadItems: event => onLoadItems(event.detail),
    });
    wrapper.openDropdown();
    onLoadItems.mockClear();
    wrapper.findOpenDropdown()!.find('[aria-expanded="false"]')!.click();
    expect(onLoadItems).not.toHaveBeenCalled();
    expect(warnOnce).toHaveBeenCalledWith(
      'ButtonDropdown',
      'Expandable groups need an `id` for `onLoadItems` to fire when they expand.'
    );
  });

  test('shows per-group loading status from getExpandableItemsAsyncLoadingState', () => {
    const { wrapper } = renderDropdown({
      items: groupItems,
      expandableGroups: true,
      getExpandableItemsAsyncLoadingState: ({ item }) => (item.id === 'g1' ? 'loading' : null),
      asyncLoadingProps: {
        loadingText: (groupId?: string) => `Loading ${groupId ?? 'items'}`,
      },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    wrapper.findExpandableCategoryById('g1')!.click();
    const groupStatus = wrapper.findStatusIndicator({ expandedGroupDropdown: true });
    expect(groupStatus).not.toBeNull();
    expect(groupStatus!.getElement()).toHaveTextContent('Loading g1');
  });

  test('shows recovery button inside expanded group when group status is "error"', () => {
    const onLoadItems = jest.fn();
    const { wrapper } = renderDropdown({
      items: groupItems,
      expandableGroups: true,
      getExpandableItemsAsyncLoadingState: ({ item }) => (item.id === 'g1' ? 'error' : null),
      asyncLoadingProps: {
        errorText: (groupId?: string) => `Error loading ${groupId ?? 'items'}`,
        recoveryText: 'Retry',
      },
      onLoadItems: event => onLoadItems(event.detail),
    });
    wrapper.openDropdown();
    wrapper.findExpandableCategoryById('g1')!.click();
    const groupRecovery = wrapper.findErrorRecoveryButton({ expandedGroupDropdown: true });
    expect(groupRecovery).not.toBeNull();
    onLoadItems.mockClear();
    groupRecovery!.click();
    expect(onLoadItems).toHaveBeenCalledWith(expect.objectContaining({ samePage: true, expandedGroupId: 'g1' }));
  });

  test('shows loading status inside expanded group without a divider when items are empty', () => {
    const { wrapper } = renderDropdown({
      items: groupItems,
      expandableGroups: true,
      getExpandableItemsAsyncLoadingState: ({ item }) => (item.id === 'g1' ? 'loading' : null),
      asyncLoadingProps: {
        loadingText: () => 'Loading group items',
      },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    wrapper.findExpandableCategoryById('g1')!.click();
    const groupStatus = wrapper.findStatusIndicator({ expandedGroupDropdown: true });
    expect(groupStatus).not.toBeNull();
    expect(groupStatus!.getElement()).toHaveTextContent('Loading group items');
    const groupDropdown = wrapper.findOpenDropdown()!.find('[data-open=true]')!;
    expect(groupDropdown.findByClassName(dropdownFooterStyles.root)!.getElement()).toHaveClass(
      dropdownFooterStyles['no-items']
    );
  });

  test('announces the group status through a live region', () => {
    const { wrapper } = renderDropdown({
      items: groupItems,
      expandableGroups: true,
      getExpandableItemsAsyncLoadingState: ({ item }) => (item.id === 'g1' ? 'loading' : null),
      asyncLoadingProps: { loadingText: () => 'Loading group items' },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    wrapper.findExpandableCategoryById('g1')!.click();
    const liveRegion = wrapper.findOpenDropdown()!.find('[data-open=true]')!.findLiveRegion();
    expect(liveRegion).not.toBeNull();
    expect(liveRegion!.getElement()).toHaveTextContent('Loading group items');
  });

  test('renders group finished text inside the group menu after its items', () => {
    const { wrapper } = renderDropdown({
      items: groupItems,
      expandableGroups: true,
      getExpandableItemsAsyncLoadingState: ({ item }) => (item.id === 'g2' ? 'finished' : null),
      asyncLoadingProps: { finishedText: (groupId?: string) => `End of ${groupId}` },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    wrapper.findExpandableCategoryById('g2')!.click();
    const groupMenu = wrapper.findOpenDropdown()!.find('[data-open=true]')!.find('ul[role="menu"]')!.getElement();
    const status = wrapper.findStatusIndicator({ expandedGroupDropdown: true })!.getElement();
    expect(status).toHaveTextContent('End of g2');
    expect(groupMenu.lastElementChild!.contains(status)).toBe(true);
    expect(groupMenu.lastElementChild!.previousElementSibling).toBe(wrapper.findItemById('g2i1')!.getElement());
  });

  test('clicking the recovery button inside a group keeps the group expanded', () => {
    const { wrapper } = renderDropdown({
      items: groupItems,
      expandableGroups: true,
      getExpandableItemsAsyncLoadingState: ({ item }) => (item.id === 'g1' ? 'error' : null),
      asyncLoadingProps: { errorText: () => 'Error', recoveryText: 'Retry' },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    wrapper.findExpandableCategoryById('g1')!.click();
    wrapper.findErrorRecoveryButton({ expandedGroupDropdown: true })!.click();
    expect(wrapper.findOpenDropdown()).not.toBeNull();
    expect(wrapper.findExpandableCategoryById('g1')!.find('[aria-expanded="true"]')).not.toBeNull();
  });

  test('fires a same-page request for the group when its recovery button is clicked', () => {
    const onLoadItems = jest.fn();
    const { wrapper } = renderDropdown({
      items: groupItems,
      expandableGroups: true,
      getExpandableItemsAsyncLoadingState: ({ item }) => (item.id === 'g1' ? 'error' : null),
      asyncLoadingProps: { errorText: () => 'Error', recoveryText: 'Retry' },
      onLoadItems: event => onLoadItems(event.detail),
    });
    wrapper.openDropdown();
    wrapper.findExpandableCategoryById('g1')!.click();
    onLoadItems.mockClear();
    wrapper.findErrorRecoveryButton({ expandedGroupDropdown: true })!.click();
    expect(onLoadItems).toHaveBeenCalledTimes(1);
    expect(onLoadItems).toHaveBeenCalledWith({
      filteringText: '',
      firstPage: false,
      samePage: true,
      expandedGroupId: 'g1',
    });
  });

  test('moves focus to the group header after its recovery button is activated', () => {
    const { wrapper } = renderDropdown({
      items: groupItems,
      expandableGroups: true,
      getExpandableItemsAsyncLoadingState: ({ item }) => (item.id === 'g1' ? 'error' : null),
      asyncLoadingProps: { errorText: () => 'Error', recoveryText: 'Retry' },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    wrapper.findExpandableCategoryById('g1')!.click();
    wrapper.findErrorRecoveryButton({ expandedGroupDropdown: true })!.click();
    expect(document.activeElement).toBe(
      wrapper.findExpandableCategoryById('g1')!.find('[aria-haspopup="true"]')!.getElement()
    );
    expect(wrapper.findOpenDropdown()).not.toBeNull();
  });

  test('moves focus to the filter input after a group recovery button is activated in filtering mode', () => {
    const { wrapper } = renderDropdown({
      items: groupItems,
      expandableGroups: true,
      filteringType: 'manual',
      getExpandableItemsAsyncLoadingState: ({ item }) => (item.id === 'g1' ? 'error' : null),
      asyncLoadingProps: { errorText: () => 'Error', recoveryText: 'Retry' },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    wrapper.findExpandableCategoryById('g1')!.click();
    const recoveryButton = wrapper.findErrorRecoveryButton({ expandedGroupDropdown: true })!;
    // Tab from the filter input lands on the recovery button, so focus is no longer on the input.
    recoveryButton.focus();
    recoveryButton.click();
    expect(document.activeElement).toBe(wrapper.findFilteringInput()!.findNativeInput().getElement());
    expect(wrapper.findOpenDropdown()).not.toBeNull();
  });

  test('root status lookups ignore the status of an expanded group', () => {
    const { wrapper } = renderDropdown({
      items: groupItems,
      expandableGroups: true,
      getExpandableItemsAsyncLoadingState: ({ item }) => (item.id === 'g1' ? 'error' : null),
      asyncLoadingProps: {
        statusType: 'finished',
        finishedText: () => 'End of results',
        errorText: () => 'Error',
        recoveryText: 'Retry',
      },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    wrapper.findExpandableCategoryById('g1')!.click();
    expect(wrapper.findErrorRecoveryButton({ expandedGroupDropdown: true })).not.toBeNull();
    expect(wrapper.findErrorRecoveryButton()).toBeNull();
    expect(wrapper.findStatusIndicator({ expandedGroupDropdown: true })!.getElement()).toHaveTextContent('Error');
    expect(wrapper.findStatusIndicator()!.getElement()).toHaveTextContent('End of results');
  });

  test('shows no finished text for a group with status "pending"', () => {
    const { wrapper } = renderDropdown({
      items: groupItems,
      expandableGroups: true,
      getExpandableItemsAsyncLoadingState: () => 'pending',
      asyncLoadingProps: { empty: () => 'No actions in this group', finishedText: () => 'End of group' },
    });
    wrapper.openDropdown();
    wrapper.findExpandableCategoryById('g1')!.click();
    expect(wrapper.findStatusIndicator({ expandedGroupDropdown: true })).toBeNull();
    wrapper.findExpandableCategoryById('g2')!.click();
    expect(wrapper.findStatusIndicator({ expandedGroupDropdown: true })).toBeNull();
  });

  test('Tab does not close the dropdown while a group recovery button is shown', () => {
    const { wrapper } = renderDropdown({
      items: groupItems,
      expandableGroups: true,
      getExpandableItemsAsyncLoadingState: ({ item }) => (item.id === 'g1' ? 'error' : null),
      asyncLoadingProps: { errorText: () => 'Error', recoveryText: 'Retry' },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    wrapper.findExpandableCategoryById('g1')!.click();
    wrapper.findOpenDropdown()!.keydown(KeyCode.tab);
    expect(wrapper.findOpenDropdown()).not.toBeNull();
    expect(wrapper.findErrorRecoveryButton({ expandedGroupDropdown: true })).not.toBeNull();
  });

  test.each([
    ['right arrow', KeyCode.right],
    ['Enter', KeyCode.enter],
  ])('fires onLoadItems with expandedGroupId when a group is expanded with %s', (_, keyCode) => {
    const onLoadItems = jest.fn();
    const { wrapper } = renderDropdown({
      items: groupItems,
      expandableGroups: true,
      getExpandableItemsAsyncLoadingState: ({ item }) => (item.id === 'g1' ? 'pending' : null),
      onLoadItems: event => onLoadItems(event.detail),
    });
    // Opening with the keyboard highlights the first group.
    wrapper.findNativeButton().keydown(KeyCode.down);
    onLoadItems.mockClear();
    wrapper.findOpenDropdown()!.keydown(keyCode);
    expect(onLoadItems).toHaveBeenCalledTimes(1);
    expect(onLoadItems).toHaveBeenCalledWith({
      filteringText: '',
      firstPage: true,
      samePage: false,
      expandedGroupId: 'g1',
    });
  });

  describe('activating while an expanded group has no items yet', () => {
    const renderLoadingGroup = () => {
      const onItemClick = jest.fn();
      const result = renderDropdown({
        items: groupItems,
        expandableGroups: true,
        getExpandableItemsAsyncLoadingState: ({ item }) => (item.id === 'g1' ? 'loading' : null),
        onLoadItems: () => {},
        onItemClick,
      });
      return { ...result, onItemClick };
    };

    test.each([
      ['Enter', 'keydown', KeyCode.enter],
      ['Space', 'keyup', KeyCode.space],
    ] as const)('%s after expanding with a click keeps the dropdown open', (_, eventType, keyCode) => {
      const { wrapper, onItemClick } = renderLoadingGroup();
      wrapper.openDropdown();
      wrapper.findExpandableCategoryById('g1')!.click();
      wrapper.findOpenDropdown()![eventType](keyCode);
      expect(wrapper.findOpenDropdown()).not.toBeNull();
      expect(wrapper.findExpandableCategoryById('g1')!.find('[aria-expanded="true"]')).not.toBeNull();
      expect(onItemClick).not.toHaveBeenCalled();
    });

    test('Enter after expanding with the keyboard keeps the dropdown open', () => {
      const { wrapper, onItemClick } = renderLoadingGroup();
      wrapper.findNativeButton().keydown(KeyCode.down);
      wrapper.findOpenDropdown()!.keydown(KeyCode.right);
      wrapper.findOpenDropdown()!.keydown(KeyCode.enter);
      expect(wrapper.findOpenDropdown()).not.toBeNull();
      expect(onItemClick).not.toHaveBeenCalled();
    });

    test('Enter activates the first item once the group items have loaded', () => {
      const { wrapper, onItemClick, rerender } = renderLoadingGroup();
      wrapper.openDropdown();
      wrapper.findExpandableCategoryById('g1')!.click();
      rerender(
        <ButtonDropdown
          items={[{ id: 'g1', text: 'Group 1', items: [{ id: 'g1i1', text: 'Loaded action' }] }, groupItems[1]]}
          expandableGroups={true}
          getExpandableItemsAsyncLoadingState={() => 'finished'}
          onLoadItems={() => {}}
          onItemClick={onItemClick}
        >
          Actions
        </ButtonDropdown>
      );
      wrapper.findOpenDropdown()!.keydown(KeyCode.enter);
      expect(onItemClick).toHaveBeenCalledWith(
        expect.objectContaining({ detail: expect.objectContaining({ id: 'g1i1' }) })
      );
    });
  });

  describe('fly-out remeasurement', () => {
    const actualCalculatePosition = jest.requireActual(
      '../../../lib/components/dropdown/dropdown-fit-handler'
    ).calculatePosition;

    // The real position calculation runs against a modelled geometry. The trigger of the fly-out leaves 150px below it
    // and 550px above it. A fly-out is as high as its items and its status, which are 31px each, so it is laid out above
    // its trigger with 5 or more of them, and below it with fewer. It is as wide as 100px + 5px per character of its
    // widest item or status text.
    const measureFlyout = (dropdown: HTMLElement) => {
      if (!dropdown.classList.contains(dropdownStyles.interior)) {
        // The menu that holds the fly-out covers the viewport.
        return { width: window.innerWidth, height: window.innerHeight };
      }
      const texts = Array.from(dropdown.querySelectorAll('[role="menuitem"]')).map(item => item.textContent!);
      const status = dropdown.querySelector('[data-awsui-button-dropdown-status]')?.textContent ?? '';
      return {
        width: 100 + 5 * Math.max(...texts.map(text => text.length), status.length),
        height: (texts.length + (status ? 1 : 0)) * 31,
      };
    };
    let geometry: ReturnType<typeof createDropdownGeometry>;
    beforeEach(() => {
      geometry = createDropdownGeometry({
        trigger: { left: 100, top: 568, width: 400, height: 32 },
        measureContent: measureFlyout,
      });
    });
    afterEach(() => {
      geometry.restore();
      (calculatePosition as jest.Mock).mockImplementation(actualCalculatePosition);
    });

    const renderGroups = (props: Partial<ButtonDropdownProps>) => (
      <ButtonDropdown
        items={groupItems}
        expandableGroups={true}
        getExpandableItemsAsyncLoadingState={() => 'finished'}
        onLoadItems={() => {}}
        {...props}
      >
        Actions
      </ButtonDropdown>
    );

    const actions = (count: number, name = 'Action'): ButtonDropdownProps.Items => [
      groupItems[0],
      {
        id: 'g2',
        text: 'Group 2',
        items: Array.from({ length: count }, (_, index) => ({ id: `g2i${index}`, text: `${name} ${index}` })),
      },
    ];
    const LOADING_TEXT = 'Loading the actions';
    const groupProps = (props: Partial<ButtonDropdownProps>): Partial<ButtonDropdownProps> => ({
      items: actions(4),
      expandableGroups: true,
      getExpandableItemsAsyncLoadingState: () => 'finished',
      asyncLoadingProps: { loadingText: () => LOADING_TEXT },
      onLoadItems: () => {},
      ...props,
    });
    const expandGroup = (props: Partial<ButtonDropdownProps>) => {
      const { wrapper, rerender } = renderDropdown(groupProps(props));
      wrapper.openDropdown();
      wrapper.findExpandableCategoryById('g2')!.click();
      const flyout = wrapper
        .findExpandableCategoryById('g2')!
        .find('[role="menu"]')!
        .getElement()
        .closest<HTMLElement>(`.${dropdownStyles.dropdown}`)!;
      return {
        layout: () => geometry.appliedLayout(flyout),
        change: (changes: Partial<ButtonDropdownProps>) =>
          rerender(
            <ButtonDropdown {...(groupProps({ ...props, ...changes }) as ButtonDropdownProps)}>Actions</ButtonDropdown>
          ),
      };
    };
    // The layout of a fly-out that is laid out for the first time with these props.
    const laidOutFor = (props: Partial<ButtonDropdownProps>) => {
      cleanup();
      return expandGroup(props).layout();
    };

    // 4 actions and a loading status are 5 rows, which do not fit into the 150px below the trigger: the fly-out opens above.
    const loading = { getExpandableItemsAsyncLoadingState: () => 'loading' as const };
    const above = (inlineSize: string) => ({ side: 'above', inlineSize, maxBlockSize: '543px', offset: '168px' });
    const below = (inlineSize: string) => ({ side: 'below', inlineSize, maxBlockSize: '140px', offset: '568px' });

    test('keeps an expanded group above the trigger when its status changes', () => {
      const { layout, change } = expandGroup(loading);
      expect(layout()).toEqual(above('195px'));
      change({ getExpandableItemsAsyncLoadingState: () => 'finished' });
      // The status is gone, so the 4 actions would fit below the trigger.
      expect(layout()).toEqual(above('140px'));
      expect(laidOutFor({})).toEqual(below('140px'));
    });

    test('keeps an expanded group above the trigger when its item count changes', () => {
      const { layout, change } = expandGroup({ items: actions(6) });
      expect(layout()).toEqual(above('140px'));
      change({ items: actions(2, 'A longer action') });
      expect(layout()).toEqual(above('185px'));
      expect(laidOutFor({ items: actions(2, 'A longer action') })).toEqual(below('185px'));
    });

    test('does not lay out an expanded group again when its status and number of items stay the same', () => {
      const { layout, change } = expandGroup({ items: actions(6) });
      expect(layout()).toEqual(above('140px'));
      change({ items: actions(6, 'A longer action') });
      expect(layout()).toEqual(above('140px'));
      expect(laidOutFor({ items: actions(6, 'A longer action') })).toEqual(above('185px'));
    });

    describe('scroll offset of the list of an expanded group', () => {
      // Wrapped items are three lines high. While the fly-out is measured, every item is forced onto a single line.
      const LINE = 20;
      const WRAPPED_LINES = 3;
      const LIST_HEIGHT = 200;
      const SCROLLED = 1500;
      const ITEMS = 40;
      const groupWithItems = (count: number): ButtonDropdownProps.Items => [
        groupItems[0],
        {
          id: 'g2',
          text: 'Group 2',
          items: Array.from({ length: count }, (_, index) => ({ id: `g2i${index}`, text: `Action ${index}` })),
        },
      ];
      let scroll: ReturnType<typeof createScrollModel>;
      beforeEach(() => {
        scroll = createScrollModel();
        // Measuring the fly-out makes a browser lay out its content, which clamps the offsets of lists that shrank.
        (calculatePosition as jest.Mock).mockImplementation((...args) => {
          scroll.layout();
          return actualCalculatePosition(...args);
        });
      });
      afterEach(() => scroll.restore());

      const expandAndScroll = () => {
        const { wrapper, rerender } = renderDropdown({
          items: groupWithItems(ITEMS),
          expandableGroups: true,
          getExpandableItemsAsyncLoadingState: () => 'finished',
          onLoadItems: () => {},
        });
        wrapper.openDropdown();
        wrapper.findExpandableCategoryById('g2')!.click();
        const list = wrapper.findExpandableCategoryById('g2')!.find('[role="menu"]')!.getElement();
        const singleLine = () => !!list.closest(`.${dropdownStyles.nowrap}`);
        scroll.makeScrollable(list, 'list', {
          clientHeight: LIST_HEIGHT,
          scrollHeight: () => list.children.length * LINE * (singleLine() ? 1 : WRAPPED_LINES),
        });
        // Only the wrapped list is long enough to scroll that far: forced onto single lines it cannot be scrolled as far.
        expect(ITEMS * LINE - LIST_HEIGHT).toBeLessThan(SCROLLED);
        list.scrollTop = SCROLLED;
        expect(list.scrollTop).toBe(SCROLLED);
        scroll.clearWrites();
        return { list, rerender };
      };

      test('a scrolled group stays at its offset when an item is added to it', () => {
        const { list, rerender } = expandAndScroll();
        rerender(renderGroups({ items: groupWithItems(ITEMS + 1) }));
        expect(list.children.length).toBe(ITEMS + 1);
        expect(list.scrollTop).toBe(SCROLLED);
        expect(scroll.writes()).toEqual([`list=${SCROLLED}`]);
      });

      test('a scrolled group stays at its offset when its loading status changes', () => {
        const { list, rerender } = expandAndScroll();
        rerender(renderGroups({ items: groupWithItems(ITEMS), getExpandableItemsAsyncLoadingState: () => 'pending' }));
        expect(list.scrollTop).toBe(SCROLLED);
        expect(scroll.writes()).toEqual([`list=${SCROLLED}`]);
      });
    });
  });

  test('does not fire onLoadItems when a group is collapsed', () => {
    const onLoadItems = jest.fn();
    const { wrapper } = renderDropdown({
      items: groupItems,
      expandableGroups: true,
      onLoadItems: event => onLoadItems(event.detail),
    });
    wrapper.openDropdown();
    wrapper.findExpandableCategoryById('g2')!.click();
    onLoadItems.mockClear();
    wrapper.findExpandableCategoryById('g2')!.click();
    expect(onLoadItems).not.toHaveBeenCalled();
  });
});

describe('ButtonDropdown async groups in filtering mode: virtual focus', () => {
  type GroupState = 'pending' | 'loading' | 'error' | 'finished';

  function StatefulDropdown({ initial, onLoad }: { initial: GroupState; onLoad: jest.Mock }) {
    const [state, setState] = React.useState<GroupState>(initial);
    const [children, setChildren] = React.useState<ButtonDropdownProps.Items>([]);
    (StatefulDropdown as any).setState = setState;
    (StatefulDropdown as any).setChildren = setChildren;
    return (
      <ButtonDropdown
        items={[{ id: 'g1', text: 'Group 1', items: children } as ButtonDropdownProps.ItemGroup]}
        expandableGroups={true}
        filteringType="manual"
        getExpandableItemsAsyncLoadingState={() => state}
        asyncLoadingProps={{ loadingText: () => 'Loading', errorText: () => 'Error', recoveryText: 'Retry' }}
        onLoadItems={event => {
          onLoad(event.detail);
          if (event.detail.samePage) {
            setState('loading');
          }
        }}
      >
        Actions
      </ButtonDropdown>
    );
  }

  function setup(initial: GroupState) {
    const onLoad = jest.fn();
    const result = render(<StatefulDropdown initial={initial} onLoad={onLoad} />);
    const wrapper = createWrapper(result.container).findButtonDropdown()!;
    wrapper.openDropdown();
    const input = wrapper.findFilteringInput()!.findNativeInput().getElement();
    const activeDescendant = () => {
      const id = input.getAttribute('aria-activedescendant');
      return id ? document.getElementById(id) : null;
    };
    return { wrapper, input, onLoad, activeDescendant };
  }

  test.each(['pending', 'finished'] as const)('points at the group header when no status renders (%s)', state => {
    const { wrapper, input, activeDescendant } = setup(state);
    input.focus();
    wrapper.findExpandableCategoryById('g1')!.click();
    expect(activeDescendant()).not.toBeNull();
    expect(activeDescendant()).toHaveTextContent('Group 1');
  });

  test('points at the loading status, then at the first item once it arrives', () => {
    const { wrapper, input, activeDescendant } = setup('loading');
    input.focus();
    wrapper.findExpandableCategoryById('g1')!.click();
    expect(document.activeElement).toBe(input);
    expect(activeDescendant()).toHaveTextContent('Loading');

    act(() => {
      (StatefulDropdown as any).setChildren([{ id: 'c1', text: 'Child 1' }]);
      (StatefulDropdown as any).setState('finished');
    });
    expect(document.activeElement).toBe(input);
    expect(activeDescendant()).toHaveTextContent('Child 1');
  });

  test('points at Retry on error, Enter retries, then loading, then the first item', () => {
    const { wrapper, input, onLoad, activeDescendant } = setup('error');
    input.focus();
    wrapper.findExpandableCategoryById('g1')!.click();
    expect(activeDescendant()).toBe(wrapper.findErrorRecoveryButton({ expandedGroupDropdown: true })!.getElement());

    onLoad.mockClear();
    wrapper.findFilteringInput()!.findNativeInput().keydown(KeyCode.enter);
    expect(onLoad).toHaveBeenCalledWith(expect.objectContaining({ samePage: true, expandedGroupId: 'g1' }));
    expect(document.activeElement).toBe(input);
    expect(wrapper.findOpenDropdown()).not.toBeNull();
    expect(activeDescendant()).toHaveTextContent('Loading');

    act(() => {
      (StatefulDropdown as any).setChildren([{ id: 'c1', text: 'Child 1' }]);
      (StatefulDropdown as any).setState('finished');
    });
    expect(document.activeElement).toBe(input);
    expect(activeDescendant()).toHaveTextContent('Child 1');
  });

  test('typing still goes into the filter input while the highlight is on Retry', () => {
    const { wrapper, input } = setup('error');
    input.focus();
    wrapper.findExpandableCategoryById('g1')!.click();
    wrapper.findFilteringInput()!.setInputValue('abc');
    expect(document.activeElement).toBe(input);
    expect(input).toHaveValue('abc');
  });
});

describe('ButtonDropdown async loading: keyboard and filtering edge cases', () => {
  const errorProps: Partial<ButtonDropdownProps> = {
    asyncLoadingProps: { statusType: 'error', errorText: () => 'Error fetching items', recoveryText: 'Retry' },
  };
  const errorGroupItems: ButtonDropdownProps.Items = [
    { id: 'i1', text: 'Cut' },
    { id: 'g1', text: 'Group 1', items: [] as ButtonDropdownProps.Items } as ButtonDropdownProps.ItemGroup,
  ];

  test('Space on the root recovery button does not activate the highlighted item after focus moves', () => {
    const onItemClick = jest.fn();
    const { wrapper } = renderDropdown({ ...errorProps, onLoadItems: () => {}, onItemClick });
    wrapper.openDropdown();
    expect(wrapper.findHighlightedItem()).not.toBeNull();
    const recoveryButton = wrapper.findErrorRecoveryButton()!;
    recoveryButton.keydown(KeyCode.space);
    // Retry moves focus to the trigger, so the keyup lands there.
    wrapper.findNativeButton().keyup(KeyCode.space);
    expect(onItemClick).not.toHaveBeenCalled();
    expect(wrapper.findOpenDropdown()).not.toBeNull();
  });

  test('Space on a group recovery button does not activate the highlighted item after focus moves', () => {
    const onItemClick = jest.fn();
    const { wrapper } = renderDropdown({
      items: errorGroupItems,
      expandableGroups: true,
      getExpandableItemsAsyncLoadingState: ({ item }) => (item.id === 'g1' ? 'error' : null),
      asyncLoadingProps: { recoveryText: 'Retry', errorText: () => 'Error' },
      onLoadItems: () => {},
      onItemClick,
    });
    wrapper.openDropdown();
    wrapper.findExpandableCategoryById('g1')!.click();
    wrapper.findErrorRecoveryButton({ expandedGroupDropdown: true })!.keydown(KeyCode.space);
    wrapper.findNativeButton().keyup(KeyCode.space);
    expect(onItemClick).not.toHaveBeenCalled();
  });

  test('Space keyup still activates the highlighted item after a normal Space keydown', () => {
    const onItemClick = jest.fn();
    const { wrapper } = renderDropdown({ ...errorProps, onLoadItems: () => {}, onItemClick });
    wrapper.openDropdown();
    wrapper.findErrorRecoveryButton()!.keydown(KeyCode.space);
    wrapper.findOpenDropdown()!.keydown(KeyCode.space);
    wrapper.findOpenDropdown()!.keyup(KeyCode.space);
    expect(onItemClick).toHaveBeenCalledTimes(1);
  });

  test.each([false, true])('Tab from the recovery button leaves the widget (expandToViewport=%s)', expandToViewport => {
    const { wrapper } = renderDropdown({ ...errorProps, onLoadItems: () => {}, expandToViewport });
    wrapper.openDropdown();
    wrapper.findErrorRecoveryButton()!.keydown(KeyCode.tab);
    expect(wrapper.findOpenDropdown()).toBeNull();
    if (expandToViewport) {
      expect(wrapper.findNativeButton().getElement()).toHaveFocus();
    }
  });

  test('Tab from a group recovery button leaves the widget when expanded to viewport', () => {
    const { wrapper } = renderDropdown({
      items: errorGroupItems,
      expandableGroups: true,
      expandToViewport: true,
      getExpandableItemsAsyncLoadingState: ({ item }) => (item.id === 'g1' ? 'error' : null),
      asyncLoadingProps: { recoveryText: 'Retry', errorText: () => 'Error' },
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    wrapper.findExpandableCategoryById('g1')!.click();
    wrapper.findErrorRecoveryButton({ expandedGroupDropdown: true })!.keydown(KeyCode.tab);
    expect(wrapper.findOpenDropdown()).toBeNull();
    expect(wrapper.findNativeButton().getElement()).toHaveFocus();
  });

  test('a query typed before closing does not fire after reopening within the debounce', () => {
    jest.useFakeTimers();
    try {
      const onLoadItems = jest.fn();
      const { wrapper } = renderDropdown({ filteringType: 'manual', onLoadItems: event => onLoadItems(event.detail) });
      wrapper.openDropdown();
      wrapper.findFilteringInput()!.setInputValue('old');
      wrapper.openDropdown();
      wrapper.openDropdown();
      onLoadItems.mockClear();
      act(() => {
        jest.advanceTimersByTime(1000);
      });
      expect(onLoadItems).not.toHaveBeenCalledWith(expect.objectContaining({ filteringText: 'old' }));
    } finally {
      jest.useRealTimers();
    }
  });

  test('groups are not expandable while a manual filter has text', () => {
    const onLoadItems = jest.fn();
    const { wrapper } = renderDropdown({
      items: errorGroupItems,
      expandableGroups: true,
      filteringType: 'manual',
      getExpandableItemsAsyncLoadingState: ({ item }) => (item.id === 'g1' ? 'pending' : null),
      onLoadItems: event => onLoadItems(event.detail),
    });
    wrapper.openDropdown();
    wrapper.findFilteringInput()!.setInputValue('Group');
    expect(wrapper.findExpandableCategoryById('g1')).toBeNull();
  });

  test('Tab from a group recovery button moves on to the root recovery button', () => {
    const { wrapper } = renderDropdown({
      ...errorProps,
      items: errorGroupItems,
      expandableGroups: true,
      getExpandableItemsAsyncLoadingState: () => 'error',
      onLoadItems: () => {},
    });
    wrapper.openDropdown();
    wrapper.findExpandableCategoryById('g1')!.click();
    wrapper.findErrorRecoveryButton({ expandedGroupDropdown: true })!.keydown(KeyCode.tab);
    expect(wrapper.findOpenDropdown()).not.toBeNull();
  });
});
