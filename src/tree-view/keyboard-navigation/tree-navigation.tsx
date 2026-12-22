// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useEffect, useMemo } from 'react';

import { SingleTabStopNavigationReset, useStableCallback } from '@cloudscape-design/component-toolkit/internal';

import { getAllFocusables } from '../../internal/components/focus-lock/utils';
import { KeyCode } from '../../internal/keycode';
import handleKey, { EventLike } from '../../internal/utils/handle-key';
import { findTreeItemByIndex, getClosestTreeItem } from './utils';

import treeItemStyles from '../tree-item/styles.css.js';

/**
 * Keyboard navigation for `navigationModel="tree"`.
 *
 * The tree items (`li[role=treeitem]`) are a single tab stop with a roving tab index:
 * * Up, Down, Home, End, Page Up and Page Down move between the visible tree items.
 * * Right expands a collapsed tree item, and moves to the first sub-item of an expanded one.
 * * Left collapses an expanded tree item, and moves to the parent of a collapsed or leaf one.
 * * Enter moves focus to the first interactive element inside the tree item.
 * * Inside the tree item, Tab and Shift+Tab loop through its interactive elements, and Escape returns focus to it.
 *
 * While focus is outside the tree view, the elements inside tree items are removed from the tab order, so that Tab
 * moves focus straight to the active tree item.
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
  // The element inside the tree view that has focus, or null when focus is outside the tree view.
  private focusedElement: null | HTMLElement = null;
  // The original `tabindex` of the elements removed from the tab order while focus is outside the tree view.
  private removedFromTabOrder = new Map<HTMLElement, null | string>();

  public init(treeView: HTMLUListElement) {
    this.treeView = treeView;
    const controller = new AbortController();
    const options = { signal: controller.signal };

    treeView.addEventListener('focusin', event => this.onFocusin(event), options);
    treeView.addEventListener('focusout', event => this.onFocusout(treeView, event), options);
    treeView.addEventListener('keydown', event => this.onKeydown(treeView, event), options);
    // Escape is handled after the handlers of the elements inside tree items, so that a control can handle it first,
    // for example to close an open dropdown. The listener is on the window, so that it runs after React handlers,
    // which are on the document (React 16) or the root container (React 17+), and so that `stopPropagation` in
    // them stops it.
    window.addEventListener('keydown', event => this.onWindowKeydown(treeView, event), options);

    if (document.activeElement instanceof HTMLElement && treeView.contains(document.activeElement)) {
      this.focusedElement = document.activeElement;
    }
    this.updateTabIndices();

    this.cleanup = () => {
      controller.abort();
      this.restoreTabOrder();
    };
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
    const active = this.getActiveTreeItem();
    for (const treeItem of this.getTreeItems()) {
      treeItem.tabIndex = treeItem === active ? 0 : -1;
    }
    if (active) {
      this.activeItemId = active.id;
      this.activeItemIndex = getTreeItemIndex(active);
    }
    // If the focused element was removed, together with its tree item or not, focus moves to the active tree item.
    const focusedElementRemoved = this.focusedElement !== null && !this.focusedElement.isConnected;
    if (focusedElementRemoved) {
      this.focusedElement = null;
      if (active && (!document.activeElement || document.activeElement === document.body)) {
        active.focus();
      }
    }
    if (!this.focusedElement) {
      this.removeFromTabOrder();
    }
  }

  private onFocusin(event: FocusEvent) {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }
    this.focusedElement = target;
    this.restoreTabOrder();

    const treeItem = getClosestTreeItem(target);
    if (treeItem) {
      this.setActiveTreeItem(treeItem);
    }
  }

  private onFocusout(treeView: HTMLUListElement, event: FocusEvent) {
    const relatedTarget = event.relatedTarget;
    if (relatedTarget instanceof Node && treeView.contains(relatedTarget)) {
      return;
    }
    const target = event.target;
    if (relatedTarget === null && target instanceof HTMLElement) {
      // Focus is lost without a new target either when the focused element is removed, which `updateTabIndices`
      // recovers from, or when the user clicks outside of any focusable element.
      setTimeout(() => {
        if (this.focusedElement === target && target.isConnected && document.activeElement !== target) {
          this.onFocusLeave();
        }
      }, 0);
      return;
    }
    this.onFocusLeave();
  }

  private onFocusLeave() {
    this.focusedElement = null;
    this.removeFromTabOrder();
  }

  // Removes the elements inside tree items from the tab order, so that Tab from outside the tree view moves focus to
  // the active tree item instead of an element inside one.
  private removeFromTabOrder() {
    if (!this.treeView) {
      return;
    }
    for (const element of getAllFocusables(this.treeView)) {
      if (element.getAttribute('data-awsui-tree-item-index') !== null) {
        continue;
      }
      const tabIndex = element.getAttribute('tabindex');
      // An element that is already removed keeps its original tab index, unless it was re-rendered with a new one.
      if (this.removedFromTabOrder.has(element) && tabIndex === '-1') {
        continue;
      }
      this.removedFromTabOrder.set(element, tabIndex);
      element.setAttribute('tabindex', '-1');
    }
  }

  private restoreTabOrder() {
    for (const [element, tabIndex] of this.removedFromTabOrder) {
      setTabIndexAttribute(element, tabIndex);
    }
    this.removedFromTabOrder.clear();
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
    } else if (event.keyCode === KeyCode.tab) {
      this.onTreeItemContentTab(treeItem, event.target, event);
    }
  }

  private onWindowKeydown(treeView: HTMLUListElement, event: KeyboardEvent) {
    const target = event.target;
    if (event.keyCode !== KeyCode.escape || event.defaultPrevented || !(target instanceof HTMLElement)) {
      return;
    }
    if (!treeView.contains(target)) {
      return;
    }
    const treeItem = getClosestTreeItem(target);
    if (treeItem && target !== treeItem) {
      event.preventDefault();
      treeItem.focus();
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
        if (treeItem.getAttribute('aria-expanded') === 'true') {
          getFirstChildTreeItem(treeItem)?.focus();
        } else {
          this.toggleTreeItem(treeItem, true);
        }
      },
      onInlineStart: () => {
        event.preventDefault();
        if (treeItem.getAttribute('aria-expanded') === 'true') {
          this.toggleTreeItem(treeItem, false);
        } else {
          getParentTreeItem(treeItem)?.focus();
        }
      },
    });
  }

  private onTreeItemContentTab(treeItem: HTMLLIElement, target: HTMLElement, event: KeyboardEvent) {
    const focusables = getTreeItemFocusables(treeItem);
    if (focusables.length === 0) {
      return;
    }
    event.preventDefault();
    const index = focusables.findIndex(element => element === target || element.contains(target));
    let next: HTMLElement;
    if (index !== -1) {
      const delta = event.shiftKey ? -1 : 1;
      next = focusables[(index + delta + focusables.length) % focusables.length];
    } else if (event.shiftKey) {
      // Focus is on an element that is not in the list, for example a non-tabbable element:
      // move to the closest interactive element before or after it in DOM order.
      next = [...focusables].reverse().find(element => isBefore(element, target)) ?? focusables[focusables.length - 1];
    } else {
      next = focusables.find(element => isBefore(target, element)) ?? focusables[0];
    }
    next.focus();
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

  // Removes the elements inside tree items from the tab order, so that the browser moves focus to the element before
  // or after the tree view. They return to the tab order when focus enters the tree view again.
  private moveFocusOutOfTreeView(treeView: HTMLUListElement) {
    this.removeFromTabOrder();
    // If the Tab key press is canceled and focus stays in the tree view, the elements return to the tab order.
    setTimeout(() => {
      if (document.activeElement instanceof Node && treeView.contains(document.activeElement)) {
        this.restoreTabOrder();
      }
    }, 0);
  }
}

function setTabIndexAttribute(element: HTMLElement, tabIndex: null | string) {
  if (tabIndex === null) {
    element.removeAttribute('tabindex');
  } else {
    element.setAttribute('tabindex', tabIndex);
  }
}

function isBefore(a: Node, b: Node) {
  return !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

function getParentTreeItem(treeItem: HTMLLIElement) {
  return treeItem.parentElement ? getClosestTreeItem(treeItem.parentElement) : null;
}

function getFirstChildTreeItem(treeItem: HTMLLIElement) {
  return treeItem.querySelector<HTMLLIElement>('li[data-awsui-tree-item-index]');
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
  const eligible = getAllFocusables(wrapper).filter(
    element =>
      element.tabIndex >= 0 &&
      // Natively disabled controls can't be focused, even with an explicit tab index.
      !element.matches(':disabled') &&
      // Elements in inert or hidden subtrees, such as the measurement copies of a control group, are not interactive.
      !element.closest('[inert], [aria-hidden="true"]')
  );
  return keepOneRadioPerGroup(eligible);
}

// Like the browser, treats a named radio group as one tab stop: its checked radio, or its first radio when none is
// checked.
function keepOneRadioPerGroup(elements: HTMLElement[]) {
  const groupKey = (radio: HTMLInputElement) => (radio.form ? radio.form : null);
  const radiosByGroup = new Map<null | HTMLFormElement, Map<string, HTMLInputElement[]>>();
  for (const element of elements) {
    if (isNamedRadio(element)) {
      const byName = radiosByGroup.get(groupKey(element)) ?? new Map<string, HTMLInputElement[]>();
      radiosByGroup.set(groupKey(element), byName);
      byName.set(element.name, [...(byName.get(element.name) ?? []), element]);
    }
  }
  return elements.filter(element => {
    if (!isNamedRadio(element)) {
      return true;
    }
    const group = radiosByGroup.get(groupKey(element))!.get(element.name)!;
    return element === (group.find(radio => radio.checked) ?? group[0]);
  });
}

function isNamedRadio(element: HTMLElement): element is HTMLInputElement {
  return element instanceof HTMLInputElement && element.type === 'radio' && element.name !== '';
}
