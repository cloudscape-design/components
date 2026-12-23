// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

import { BaseComponentProps } from '../types/base-component';
import { NonCancelableEventHandler } from '../types/events';

export interface TreeViewProps<T = any> extends BaseComponentProps {
  /**
   * Specifies the top-level items to display in the tree view. Use `getItemChildren` to provide nested items.
   */
  items: ReadonlyArray<T>;

  /**
   * Use this property to map your data to tree view items. This property must return an object with the following properties:
   * * `content` (ReactNode) - The content of the item.
   * * `icon` (ReactNode) - (Optional) The icon of the item.
   * * `secondaryContent` (ReactNode) - (Optional) Secondary content of the item, such as a description of the item.
   * * `actions` (ReactNode) - (Optional) Actions related to the item. Use [button](/components/button/?tabId=playground&example=inline-icon-button) with inline-icon or inline-link variants. For items with multiple actions, use [button dropdown](/components/button-dropdown/?tabId=playground&example=inline-icon-button-dropdown) with the inline-icon variant.
   * * `announcementLabel` (string) - (Optional) An announcement label for the item, used for labeling the toggle button. By default, the `content` is used. Make sure to provide the `announcementLabel` if `content` is not a string.
   */
  renderItem: (item: T, index: number) => TreeViewProps.TreeItem;

  /**
   * Provides a unique identifier for each tree view item.
   */
  getItemId: (item: T, index: number) => string;

  /**
   * Specifies the nested items that are displayed when a tree view item gets expanded.
   */
  getItemChildren: (item: T, index: number) => ReadonlyArray<T> | undefined;

  /**
   * Provides the IDs of the expanded tree view items. It controls whether an item is expanded or collapsed.
   */
  expandedItems?: ReadonlyArray<string>;

  /**
   * Provides an `aria-label` to the tree view that screen readers can read (for accessibility).
   * Don't use `ariaLabel` and `ariaLabelledby` at the same time.
   */
  ariaLabel?: string;

  /**
   * Sets the `aria-labelledby` property on the tree view.
   * If there's a visible label element that you can reference, use this instead of `ariaLabel`.
   * Don't use `ariaLabel` and `ariaLabelledby` at the same time.
   */
  ariaLabelledby?: string;

  /**
   * Sets the `aria-describedby` property on the tree view.
   */
  ariaDescribedby?: string;

  /**
   * Specifies the semantics of the tree view:
   * * `tree` (default) - Renders a tree widget. Items have the `treeitem` role, the tree view is a single tab stop, and users move between items with the arrow keys. Use only when treeitems are all interactive.
   * * `list` - Renders nested lists (`ul` and `li` elements with the `list` and `listitem` roles). Expand toggles and item actions are in the normal tab order, and arrow-key navigation is turned off.
   */
  ariaRole?: TreeViewProps.AriaRole;

  /**
   * Specifies the keyboard navigation model when `ariaRole` is `tree`:
   * * `grid` (default) - Focus moves to the toggle of a tree item. Left and Right arrow keys move between the toggle
   *   and the registered elements inside the tree item, such as buttons and links.
   * * `tree` - Focus moves to the tree item. Right arrow key expands a collapsed tree item and moves to the first sub-item
   *   of an expanded one. Left arrow key collapses an expanded tree item and moves to the parent of a collapsed one.
   *   Enter moves focus to the first interactive element inside the tree item, for example the toggle or a control group.
   *   Tab and Shift+Tab loop through the interactive elements of the tree item, and Escape returns focus to the tree item.
   *   Use it when tree items contain form controls, such as selects and inputs.
   *
   * The property is ignored when `ariaRole` is `list`.
   */
  navigationModel?: TreeViewProps.NavigationModel;

  /**
   * Shows connector lines highlighting hierarchy between parent and child items.
   */
  connectorLines?: TreeViewProps.ConnectorLinesVariant;

  /**
   * Called when an item expands or collapses.
   */
  onItemToggle?: NonCancelableEventHandler<TreeViewProps.ItemToggleDetail<T>>;

  /**
   * An object containing all the necessary localized strings required by the component.
   * @i18n
   */
  i18nStrings?: TreeViewProps.I18nStrings<T>;

  /**
   * Use this property to display a custom icon in the toggle button.
   *
   * @deprecated Use the `IconProvider` `componentIcons['tree-view'].expandToggle` property instead.
   * This property takes precedence when both are set.
   */
  renderItemToggleIcon?: (data: TreeViewProps.ItemToggleRenderIconData) => React.ReactNode;
}

export namespace TreeViewProps {
  export interface TreeItem {
    content: React.ReactNode;
    icon?: React.ReactNode;
    secondaryContent?: React.ReactNode;
    actions?: React.ReactNode;
    announcementLabel?: string;
  }

  export interface ItemToggleDetail<T> {
    id: string;
    item: T;
    expanded: boolean;
  }

  export interface ItemToggleRenderIconData {
    expanded: boolean;
  }

  export type ConnectorLinesVariant = 'vertical' | 'none';

  export type AriaRole = 'tree' | 'list';

  export type NavigationModel = 'grid' | 'tree';

  export interface I18nStrings<T> {
    collapseButtonLabel?: (item: T) => string;
    expandButtonLabel?: (item: T) => string;
  }
}
