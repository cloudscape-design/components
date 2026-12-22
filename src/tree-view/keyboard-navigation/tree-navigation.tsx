// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useEffect, useMemo } from 'react';

import { SingleTabStopNavigationReset, useStableCallback } from '@cloudscape-design/component-toolkit/internal';

import { getAllFocusables } from '../../internal/components/focus-lock/utils';
import { KeyCode } from '../../internal/keycode';
import handleKey, { EventLike } from '../../internal/utils/handle-key';
import { findTreeItemByIndex, getClosestTreeItem, isElementDisabled } from './utils';

import treeItemStyles from '../tree-item/styles.css.js';

/**
 * Keyboard navigation for `navigationModel="tree"`.
 *
 * The tree items (`li[role=treeitem]`) are a single tab stop with a roving tab index:
 * * Up, Down, Home, End, Page Up and Page Down move between the visible tree items.
 * * Left and Right collapse and expand tree items that have sub-items.
 * * Enter moves focus to the first interactive element inside the tree item.
 * * Inside the tree item, Tab and Shift+Tab loop through its interactive elements, and Escape returns focus to it.
 *
 * The elements inside tree items keep their own keyboard behavior and don't need to register with the navigation.
 */
export function TreeKeyboardNavigationProvider({
  getTreeView,
  children,
}: {
  getTreeView: () => null | HTMLUListElement;
  children: React.ReactNode;
}) {
  const processor = useMemo(() => new TreeKeyboardNavigationProcessor(), []);
  const getTreeViewStable = useStableCallback(getTreeView);

  useEffect(() => {
    const treeView = getTreeViewStable();
    if (treeView) {
      processor.init(treeView);
      return processor.cleanup;
    }
  }, [processor, getTreeViewStable]);

  // Notify the processor of the new render, so that new tree items get the right tab index.
  useEffect(() => {
    processor.refresh();
  });

  // Elements inside tree items, such as buttons, must not take part in an outer single tab stop navigation.
  return <SingleTabStopNavigationReset>{children}</SingleTabStopNavigationReset>;
}

export class TreeKeyboardNavigationProcessor {
  private treeView: null | HTMLUListElement = null;
  private activeItemId: null | string = null;
  private activeItemIndex = 0;
  private tabPressed = false;

  public init(treeView: HTMLUListElement) {
    this.treeView = treeView;
    const controller = new AbortController();
    const options = { signal: controller.signal };

    treeView.addEventListener('focusin', event => this.onFocusin(treeView, event), options);
    treeView.addEventListener('keydown', event => this.onKeydown(treeView, event), options);
    // Tab and pointer interactions are tracked on the document to know how focus enters the tree view.
    document.addEventListener('keydown', this.onDocumentKeydown, { ...options, capture: true });
    document.addEventListener('pointerdown', this.onDocumentPointerdown, { ...options, capture: true });

    this.updateTabIndices();

    this.cleanup = () => controller.abort();
  }

  public cleanup = () => {
    // Do nothing before initialized.
  };

  public refresh() {
    // Timeout ensures the newly rendered tree items are in the DOM.
    setTimeout(() => this.updateTabIndices(), 0);
  }

  private getTreeItems(): HTMLLIElement[] {
    return this.treeView ? Array.from(this.treeView.querySelectorAll('li[data-awsui-tree-item-index]')) : [];
  }

  private getActiveTreeItem(): null | HTMLLIElement {
    const treeItems = this.getTreeItems();
    const active = treeItems.find(item => item.id === this.activeItemId);
    if (active) {
      return active;
    }
    // When the active tree item is removed, the tree item at the same position takes over.
    const index = Math.min(this.activeItemIndex, treeItems.length - 1);
    return treeItems[index] ?? null;
  }

  private setActiveTreeItem(treeItem: HTMLLIElement) {
    this.activeItemId = treeItem.id;
    this.activeItemIndex = getTreeItemIndex(treeItem);
    this.updateTabIndices();
  }

  private updateTabIndices() {
    const wasActiveRemoved = this.activeItemId !== null && !this.getTreeItems().some(i => i.id === this.activeItemId);
    const active = this.getActiveTreeItem();
    for (const treeItem of this.getTreeItems()) {
      treeItem.tabIndex = treeItem === active ? 0 : -1;
    }
    if (active) {
      this.activeItemId = active.id;
      this.activeItemIndex = getTreeItemIndex(active);
    }
    // If the focused tree item was removed, focus moves to the tree item that takes its place.
    if (wasActiveRemoved && active && (!document.activeElement || document.activeElement === document.body)) {
      active.focus();
    }
  }

  private onDocumentKeydown = (event: KeyboardEvent) => {
    this.tabPressed = event.keyCode === KeyCode.tab;
  };

  private onDocumentPointerdown = () => {
    this.tabPressed = false;
  };

  private onFocusin(treeView: HTMLUListElement, event: FocusEvent) {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }
    const treeItem = getClosestTreeItem(target);
    if (!treeItem) {
      return;
    }

    // When focus enters the tree view with Tab, it moves to the active tree item rather than an element inside one.
    const enteredFromOutside = !(event.relatedTarget instanceof Node) || !treeView.contains(event.relatedTarget);
    if (this.tabPressed && enteredFromOutside && target !== treeItem) {
      this.tabPressed = false;
      // The tree view contains at least the focused tree item, so there is always an active tree item.
      this.getActiveTreeItem()!.focus();
      return;
    }

    this.setActiveTreeItem(treeItem);
  }

  private onKeydown(treeView: HTMLUListElement, event: KeyboardEvent) {
    if (!(event.target instanceof HTMLElement)) {
      return;
    }
    const treeItem = getClosestTreeItem(event.target);
    if (!treeItem) {
      return;
    }
    if (event.target === treeItem) {
      this.onTreeItemKeydown(treeView, treeItem, event);
    } else {
      this.onTreeItemContentKeydown(treeItem, event.target, event);
    }
  }

  private onTreeItemKeydown(treeView: HTMLUListElement, treeItem: HTMLLIElement, event: KeyboardEvent) {
    if (event.keyCode === KeyCode.enter) {
      const [first] = getTreeItemFocusables(treeItem);
      if (first) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    if (event.keyCode === KeyCode.tab) {
      this.moveFocusOutOfTreeView(treeView);
      return;
    }
    const moveBy = (by: number) => {
      event.preventDefault();
      // The tree view contains at least the current tree item, so a target tree item is always found.
      findTreeItemByIndex(treeView, getTreeItemIndex(treeItem) + by, by)!.focus();
    };
    const eventLike: EventLike = {
      keyCode: event.keyCode,
      shiftKey: event.shiftKey,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      currentTarget: treeView,
    };
    handleKey(eventLike, {
      onBlockStart: () => moveBy(-1),
      onBlockEnd: () => moveBy(1),
      onPageUp: () => moveBy(-10),
      onPageDown: () => moveBy(10),
      onHome: () => moveBy(-Infinity),
      onEnd: () => moveBy(Infinity),
      onInlineEnd: () => {
        event.preventDefault();
        this.toggleTreeItem(treeItem, true);
      },
      onInlineStart: () => {
        event.preventDefault();
        this.toggleTreeItem(treeItem, false);
      },
    });
  }

  private onTreeItemContentKeydown(treeItem: HTMLLIElement, target: HTMLElement, event: KeyboardEvent) {
    if (event.keyCode === KeyCode.escape) {
      // Let the control handle Escape first, for example to close an open dropdown.
      // The tree item toggle also has `aria-expanded`, but it has no popup.
      const hasExpandedPopup =
        target.getAttribute('aria-expanded') === 'true' && target !== getTreeItemToggle(treeItem);
      if (event.defaultPrevented || hasExpandedPopup) {
        return;
      }
      event.preventDefault();
      treeItem.focus();
      return;
    }
    if (event.keyCode === KeyCode.tab) {
      const focusables = getTreeItemFocusables(treeItem);
      if (focusables.length === 0) {
        return;
      }
      event.preventDefault();
      const index = focusables.findIndex(element => element === target || element.contains(target));
      const delta = event.shiftKey ? -1 : 1;
      const nextIndex = index === -1 ? 0 : (index + delta + focusables.length) % focusables.length;
      focusables[nextIndex].focus();
    }
  }

  private toggleTreeItem(treeItem: HTMLLIElement, expand: boolean) {
    const expanded = treeItem.getAttribute('aria-expanded');
    // Only tree items with sub-items have `aria-expanded`.
    if (expanded === null || (expanded === 'true') === expand) {
      return;
    }
    // Tree items with sub-items always render the toggle.
    getTreeItemToggle(treeItem)!.click();
  }

  // Removes the elements inside the tree view from the tab order for the duration of the Tab key press,
  // so that the browser moves focus to the element before or after the tree view.
  private moveFocusOutOfTreeView(treeView: HTMLUListElement) {
    const restore: Array<() => void> = [];
    for (const element of getAllFocusables(treeView)) {
      if (element === document.activeElement) {
        continue;
      }
      const tabIndex = element.getAttribute('tabindex');
      element.setAttribute('tabindex', '-1');
      restore.push(() =>
        tabIndex === null ? element.removeAttribute('tabindex') : element.setAttribute('tabindex', tabIndex)
      );
    }
    setTimeout(() => restore.forEach(fn => fn()), 0);
  }
}

function getTreeItemIndex(treeItem: HTMLLIElement) {
  return Number(treeItem.getAttribute('data-awsui-tree-item-index'));
}

// Every tree item renders a content wrapper.
function getTreeItemContentWrapper(treeItem: HTMLLIElement) {
  return treeItem.querySelector(`:scope > .${treeItemStyles['treeitem-content-wrapper']}`) as HTMLElement;
}

function getTreeItemToggle(treeItem: HTMLLIElement) {
  return getTreeItemContentWrapper(treeItem).querySelector<HTMLElement>(`.${treeItemStyles['tree-item-focus-target']}`);
}

// The interactive elements of the tree item, in DOM order: the toggle, the content and the actions.
// The elements of nested tree items are not included.
function getTreeItemFocusables(treeItem: HTMLLIElement) {
  const wrapper = getTreeItemContentWrapper(treeItem);
  // Elements in inert or hidden subtrees, such as the measurement copies of a control group, are not interactive.
  return getAllFocusables(wrapper).filter(
    element => element.tabIndex >= 0 && !isElementDisabled(element) && !element.closest('[inert], [aria-hidden="true"]')
  );
}
