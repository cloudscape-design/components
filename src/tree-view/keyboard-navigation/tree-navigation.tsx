// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useEffect, useMemo } from 'react';

import { SingleTabStopNavigationReset, useStableCallback } from '@cloudscape-design/component-toolkit/internal';

import { getAllFocusableCandidates, getAllFocusables } from '../../internal/components/focus-lock/utils';
import { KeyCode } from '../../internal/keycode';
import handleKey, { EventLike } from '../../internal/utils/handle-key';
import { nodeBelongs } from '../../internal/utils/node-belongs';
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
 * * Inside the tree item, Tab and Shift+Tab loop through its interactive elements, and Escape returns focus to it
 *   (see `onTreeNavigationKeyDown`).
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

/**
 * Handles Escape and Tab inside tree items. It must be set as the `onKeyDown` handler of the tree view (`ul`), so that it runs
 * in the React bubbling phase: after the handlers of the elements inside tree items, including portalled ones, and
 * before the handlers of ancestors, such as a modal that is dismissed on Escape.
 *
 * Like the other Cloudscape components, a control signals that it handled Escape by stopping its propagation, for
 * example to close an open dropdown. Then this handler doesn't run. `preventDefault` alone doesn't count, because
 * controls call it on every Escape, also when they are closed and have nothing to close.
 *
 * Tab and Shift+Tab loop through the interactive elements of the tree item, unless a control consumes the key press,
 * for example to indent text in a code editor, by canceling it or stopping its propagation.
 */
export function onTreeNavigationKeyDown(event: React.KeyboardEvent<HTMLUListElement>) {
  if (!(event.target instanceof HTMLElement)) {
    return;
  }
  if (event.keyCode === KeyCode.tab) {
    onTreeItemContentTab(event.currentTarget, event.target, event);
    return;
  }
  if (event.keyCode !== KeyCode.escape) {
    return;
  }
  const treeItem = getOwningTreeItem(event.currentTarget, event.target);
  if (treeItem && event.target !== treeItem) {
    event.preventDefault();
    event.stopPropagation();
    treeItem.focus();
  }
}

export class TreeKeyboardNavigationProcessor {
  private treeView: null | HTMLUListElement = null;
  private activeItemId: null | string = null;
  private activeItemIndex = 0;
  // The element that has focus and belongs to the tree view, including portalled content of its controls,
  // or null when focus is outside the tree view.
  private focusedElement: null | HTMLElement = null;
  // The `tabindex` of the elements that are removed from the tab order while focus is outside the tree view.
  // It is restored when focus enters the tree view.
  private removedFromTabOrder = new Map<HTMLElement, null | string>();
  // Detects controls that are added, enabled or get a new tab index without a render of the tree view,
  // for example when a stateful component returned by `renderItem` updates.
  private observer: null | MutationObserver = null;

  public init(treeView: HTMLUListElement) {
    this.treeView = treeView;
    const controller = new AbortController();
    const options = { signal: controller.signal };

    treeView.addEventListener('keydown', event => this.onKeydown(treeView, event), options);
    // Focus is tracked on the document, so that focus moving to and from portalled content of controls,
    // such as an open dropdown with `expandToViewport`, isn't mistaken for focus entering or leaving the tree view.
    document.addEventListener('focusin', event => this.onDocumentFocusin(treeView, event), options);
    document.addEventListener('focusout', event => this.onDocumentFocusout(treeView, event), options);

    this.observer = new MutationObserver(records => this.onMutations(records));
    this.observer.observe(treeView, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['tabindex', 'disabled'],
    });

    // An element can have focus before the navigation is initialized, for example an input with `autoFocus`.
    if (document.activeElement instanceof HTMLElement && nodeBelongs(treeView, document.activeElement)) {
      this.onFocusEnter(treeView, document.activeElement);
    } else {
      this.updateTabIndices();
    }

    this.cleanup = () => {
      controller.abort();
      this.observer?.disconnect();
      this.observer = null;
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
    // If the focused element was removed, together with its tree item or not, focus moves to the active tree item.
    const focusedElementRemoved = this.focusedElement !== null && !this.focusedElement.isConnected;
    if (focusedElementRemoved) {
      this.focusedElement = null;
    }
    const active = this.getActiveTreeItem();
    this.withoutObserving(() => {
      for (const treeItem of this.getTreeItems()) {
        treeItem.tabIndex = treeItem === active ? 0 : -1;
      }
    });
    if (active) {
      this.activeItemId = active.id;
      this.activeItemIndex = getTreeItemIndex(active);
    }
    if (focusedElementRemoved && active && (!document.activeElement || document.activeElement === document.body)) {
      active.focus();
    }
    if (!this.focusedElement) {
      this.removeFromTabOrder();
    }
  }

  private onDocumentFocusin(treeView: HTMLUListElement, event: FocusEvent) {
    const target = event.target;
    if (target instanceof HTMLElement && nodeBelongs(treeView, target)) {
      this.onFocusEnter(treeView, target);
    } else if (this.focusedElement) {
      this.onFocusLeave();
    }
  }

  private onDocumentFocusout(treeView: HTMLUListElement, event: FocusEvent) {
    const target = event.target;
    // When focus moves to another element, its `focusin` tells whether focus has left the tree view.
    if (event.relatedTarget instanceof Element || target !== this.focusedElement || !(target instanceof HTMLElement)) {
      return;
    }
    // Focus is lost without a new target either when the focused element is removed, which `updateTabIndices`
    // recovers from, or when the user clicks outside of any focusable element.
    setTimeout(() => {
      const activeElement = document.activeElement;
      const focusIsInside = activeElement instanceof Node && nodeBelongs(treeView, activeElement);
      if (this.focusedElement === target && target.isConnected && !focusIsInside) {
        this.onFocusLeave();
      }
    }, 0);
  }

  private onFocusEnter(treeView: HTMLUListElement, target: HTMLElement) {
    // Changes made while focus was outside, but not yet reported by the observer, for example a new tab index of a
    // control that is focused right after it updates, must be taken into account before the tab order is restored.
    this.flushMutations();
    this.focusedElement = target;
    this.restoreTabOrder();

    const treeItem = getOwningTreeItem(treeView, target);
    if (treeItem) {
      this.setActiveTreeItem(treeItem);
    }
  }

  private onFocusLeave() {
    this.focusedElement = null;
    this.removeFromTabOrder();
  }

  private onMutations(records: MutationRecord[]) {
    // The focused element can be removed without a render of the tree view, for example by a stateful component
    // returned by `renderItem`. Then focus moves to the active tree item, as it does after a render.
    if (this.focusedElement && !this.focusedElement.isConnected) {
      this.updateTabIndices();
      return;
    }
    if (this.focusedElement) {
      return;
    }
    // A control that is already removed from the tab order and gets a new tab index, for example when its `tabIndex`
    // property changes, keeps it as the tab index to restore.
    for (const record of records) {
      const element = record.target;
      if (
        record.attributeName === 'tabindex' &&
        element instanceof HTMLElement &&
        this.removedFromTabOrder.has(element)
      ) {
        this.removedFromTabOrder.set(element, element.getAttribute('tabindex'));
      }
    }
    this.removeFromTabOrder({ force: true });
  }

  private flushMutations() {
    const pending = this.observer?.takeRecords() ?? [];
    if (pending.length > 0) {
      this.onMutations(pending);
    }
  }

  // Runs the callback without the observer reporting the DOM changes it makes.
  private withoutObserving(callback: () => void) {
    this.flushMutations();
    callback();
    this.observer?.takeRecords();
  }

  // Removes the elements inside tree items from the tab order, so that Tab from outside the tree view moves focus to
  // the active tree item instead of an element inside one.
  private removeFromTabOrder({ force = false } = {}) {
    const treeView = this.treeView;
    if (!treeView) {
      return;
    }
    const apply = () => {
      // Elements that are no longer in the DOM are forgotten, so that they can be garbage collected.
      for (const element of this.removedFromTabOrder.keys()) {
        if (!element.isConnected) {
          this.removedFromTabOrder.delete(element);
        }
      }
      // Hidden elements are included, so that they stay out of the tab order when they are revealed later,
      // for example by a change of their `hidden` attribute or class.
      for (const element of getAllFocusableCandidates(treeView)) {
        if (element.getAttribute('data-awsui-tree-item-index') !== null) {
          continue;
        }
        if (!this.removedFromTabOrder.has(element)) {
          this.removedFromTabOrder.set(element, element.getAttribute('tabindex'));
        }
        if (element.getAttribute('tabindex') !== '-1') {
          element.setAttribute('tabindex', '-1');
        }
      }
    };
    if (force) {
      apply();
      this.observer?.takeRecords();
    } else {
      this.withoutObserving(apply);
    }
  }

  private restoreTabOrder() {
    this.withoutObserving(() => {
      for (const [element, tabIndex] of this.removedFromTabOrder) {
        if (element.isConnected) {
          setTabIndexAttribute(element, tabIndex);
        }
      }
      this.removedFromTabOrder.clear();
    });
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
      if (document.activeElement instanceof Node && nodeBelongs(treeView, document.activeElement)) {
        this.restoreTabOrder();
      }
    }, 0);
  }
}

function onTreeItemContentTab(
  treeView: HTMLUListElement,
  target: HTMLElement,
  event: React.KeyboardEvent<HTMLUListElement>
) {
  // Tab from portalled content, such as an open dropdown, is left to the control.
  const treeItem = treeView.contains(target) ? getClosestTreeItem(target) : null;
  if (!treeItem || target === treeItem || event.isDefaultPrevented()) {
    return;
  }
  const focusables = getTreeItemFocusables(treeItem);
  if (focusables.length === 0) {
    return;
  }
  event.preventDefault();
  const index = findFocusableIndex(focusables, target);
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

// The index of the focused element, or of the innermost interactive element that contains it.
// An exact match comes first, because interactive elements can be nested, for example the month navigation buttons
// inside the focusable calendar dialog of a date picker.
function findFocusableIndex(focusables: HTMLElement[], target: HTMLElement) {
  const exact = focusables.indexOf(target);
  if (exact !== -1) {
    return exact;
  }
  // Ancestors come before their descendants in DOM order, so the last match is the innermost one.
  for (let index = focusables.length - 1; index >= 0; index--) {
    if (focusables[index].contains(target)) {
      return index;
    }
  }
  return -1;
}

// The tree item that the element belongs to. Portalled content, such as a dropdown with `expandToViewport`,
// belongs to the tree item of the element that it refers to.
function getOwningTreeItem(treeView: HTMLUListElement, element: HTMLElement): null | HTMLLIElement {
  if (treeView.contains(element)) {
    return getClosestTreeItem(element);
  }
  const portal = element.closest<HTMLElement>('[data-awsui-referrer-id]');
  const referrer = portal ? document.getElementById(portal.dataset.awsuiReferrerId ?? '') : null;
  return referrer && treeView.contains(referrer) ? getClosestTreeItem(referrer) : null;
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
