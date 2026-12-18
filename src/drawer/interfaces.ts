// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import React from 'react';

import { IconProps } from '../icon/interfaces';
import { BaseComponentProps } from '../types/base-component';
import { NonCancelableEventHandler } from '../types/events';

export interface DrawerProps extends BaseComponentProps {
  /**
   * Header of the drawer.
   *
   * It should contain the only `h2` used in the drawer.
   */
  header?: React.ReactNode;

  /**
   * Main content of the drawer.
   */
  children?: React.ReactNode;

  /**
   * Renders the drawer in a loading state. We recommend that you also set a `i18nStrings.loadingText`.
   */
  loading?: boolean;

  /**
   * Determines whether the drawer content has padding. If `true`, removes the default padding from the content area.
   */
  disableContentPaddings?: boolean;

  /**
   * An object containing all the necessary localized strings required by the component.
   * - `loadingText` - The text that's displayed when the drawer is in a loading state.
   * - `resizeHandleAriaLabel` - Aria label for the resize handle.
   * - `resizeHandleTooltipText` - Tooltip text for the resize handle.
   * @i18n
   */
  i18nStrings?: DrawerProps.I18nStrings;

  /**
   * Actions for the header. Available only if you specify the `header` property.
   */
  headerActions?: React.ReactNode;

  /**
   * Sticky footer content that remains visible at the bottom during scroll.
   *
   * Automatically becomes non-sticky when scrollable content area is too small
   * to ensure content remains accessible (not covered by the footer).
   */
  footer?: React.ReactNode;

  /**
   * Sets the ARIA role of the drawer.
   * - `"region"` (default for non-`static` positions) — exposes the drawer as a
   * landmark region. The drawer receives focus when opened.
   * - `"presentation"` (default for `position="static"`) — removes landmark semantics
   * from the drawer body. Use this when the containing element already provides the
   * appropriate semantic role (e.g. a wrapping `<nav>` or `<aside>`). The drawer does not
   * receive focus when opened.
   */
  role?: 'region' | 'presentation';

  /**
   * Sets the `aria-label` on the drawer body.
   * By default the body is labelled by the drawer's `header` content. Use this when you need a different
   * or more specific label (e.g. to include additional context or exclude parts of the header).
   * Does not apply when `role="presentation"`. Don't use `ariaLabel` and `ariaLabelledby` at the same time.
   */
  ariaLabel?: string;

  /**
   * Sets the `aria-labelledby` on the drawer body.
   * By default the body is labelled by the drawer's `header` content. Use this when you need a different
   * or more specific label (e.g. to include additional context or exclude parts of the header).
   * Does not apply when `role="presentation"`. Don't use `ariaLabel` and `ariaLabelledby` at the same time.
   */
  ariaLabelledby?: string;

  /**
   * Specifies the CSS positioning mode of the drawer, and supports the following options:
   * * `static` (default) - The drawer is positioned in the normal document flow.
   * * `sticky` - The drawer sticks to its nearest scrolling ancestor. Only meaningful with `placement="top"` or `placement="bottom"`.
   * Using `sticky` with `placement="start"` or `placement="end"` falls back to `static`.
   * * `absolute` - The drawer is positioned relative to its nearest positioned ancestor.
   * * `fixed` - The drawer is positioned relative to the viewport.
   *
   * A drawer anchored to the top or bottom grows with its content up to the available height.
   *
   * Do not use this property when using drawers inside app layout.
   */
  position?: DrawerProps.Position;

  /**
   * Specifies which edge of its container the drawer is anchored to, and supports these options:
   * * `start` - Anchored to the inline-start edge.
   * * `end` - (default) Anchored to the inline-end edge.
   * * `top` - Anchored to the top edge.
   * * `bottom` - Anchored to the bottom edge.
   *
   * Do not use this property when using drawers inside app layout.
   */
  placement?: DrawerProps.Placement;

  /**
   * Specifies the distance in pixels between the drawer and the edges of its container.
   * Applicable when using `position="absolute"` or `position="fixed"`.
   * Supported properties:
   * * `start` - Distance from the inline-start edge. Not applicable when `placement` is `"end"`.
   * * `end` - Distance from the inline-end edge. Not applicable when `placement` is `"start"`.
   * * `top` - Distance from the top edge. Not applicable when `placement` is `"bottom"`.
   * * `bottom` - Distance from the bottom edge. Not applicable when `placement` is `"top"`.
   *
   * Do not use this property when using drawers inside app layout.
   */
  offset?: DrawerProps.Offset;

  /**
   * Sets the drawer size in pixels: the width when `placement` is `"start"` or `"end"`, and the height
   * when `placement` is `"top"` or `"bottom"`. The drawer scrolls when its content doesn't fit.
   * If not set, the drawer is sized by its content.
   * Applicable when using `position="absolute"` or `position="fixed"`, or with any position when `resizable` is set.
   *
   * When `resizable` is set, handle the `onResize` event to update this value. If not set, a resizable
   * drawer is 290 pixels.
   *
   * Do not use this property when using drawers inside app layout.
   */
  size?: number;

  /**
   * Makes the drawer resizable by showing a resize handle. The resize handle position is
   * determined by the `placement` prop - it appears on the edge opposite to the anchored edge.
   *
   * Do not use this property when using drawers inside app layout.
   */
  resizable?: boolean;

  /**
   * Minimum size in pixels when resizing. The drawer cannot be resized smaller than this value.
   * Applicable when `resizable` is set.
   *
   * Do not use this property when using drawers inside app layout.
   */
  minSize?: number;

  /**
   * Maximum size in pixels when resizing. The drawer cannot be resized larger than this value.
   * The drawer also cannot be resized larger than the space available in the viewport or container,
   * which is the maximum when this property is not set.
   * Applicable when `resizable` is set.
   *
   * Do not use this property when using drawers inside app layout.
   */
  maxSize?: number;

  /**
   * Called continuously while the drawer is being resized. Use this to update the `size` property.
   *
   * Do not use this property when using drawers inside app layout.
   */
  onResize?: NonCancelableEventHandler<DrawerProps.ResizeDetail>;

  /**
   * Specifies the distance in pixels from the top or bottom edge of the scrolling container
   * at which the drawer sticks. Applicable only when using `position="sticky"` with `placement="top"` or `placement="bottom"`.
   * * Supported properties:
   * * `top` - Distance from the top of the scrolling container.
   * * `bottom` - Distance from the bottom of the scrolling container.
   *
   * Do not use this property when using drawers inside app layout.
   */
  stickyOffset?: DrawerProps.StickyOffset;

  /**
   * Sets the CSS `z-index` of the drawer. Use this to control stacking order when the drawer
   * overlaps other positioned elements on the page.
   *
   * Applicable when using `position="sticky"`, `position="absolute"`, or `position="fixed"`. Defaults to 830.
   *
   * Do not use this property when using drawers inside app layout.
   */
  zIndex?: number;

  /**
   * When defined, renders a close button in the header with the provided configuration.
   * The close button fires the `onClose` event with method `'close-action'` when
   * clicked.
   *
   * Do not place interactive elements like links or buttons in `disabledReason`.
   *
   * Do not use this property when using drawers inside app layout.
   */
  closeAction?: DrawerProps.CloseActionProps;

  /**
   * Hides the close action slot next to the header actions, which is present even
   * when close action is not set. Use it when a close action is not needed, or a
   * custom close action implementation is used.
   *
   * Do not use this property when using drawers inside app layout.
   */
  hideCloseAction?: boolean;

  /**
   * Called when the user performs a close action. The `event.detail.method` indicates the trigger:
   * * `'close-action'` - The close button was clicked.
   * * `'backdrop-click'` - The backdrop was clicked (only when `backdrop=true`).
   * * `'escape'` - The Escape key was pressed (only when `backdrop=true`).
   *
   * Do not use this property when using drawers inside app layout.
   */
  onClose?: NonCancelableEventHandler<DrawerProps.CloseDetail>;

  /**
   * Drawer open state. Set to `true` to show the drawer, `false` to hide it.
   * Handle the `onClose` event to update this value when the user requests to close the drawer.
   *
   * When the property is unset - the drawer is always visible, and the built-in focus in/out behaviors are disabled.
   *
   * Do not use this property when using drawers inside app layout.
   */
  open?: boolean;

  /**
   * Shows a semi-transparent backdrop behind the drawer when open. Used with `absolute`
   * and `fixed` positions.
   *
   * When a backdrop is set, the keyboard focus is trapped inside the drawer by default
   * to prevent it from moving to elements covered by the backdrop. This can be overridden
   * with `focusBehavior.trapFocus`.
   *
   * Do not use this property when using drawers inside app layout.
   */
  backdrop?: boolean;

  /**
   * Customizes focus-related behavior:
   *
   * - `autoFocus` - Whether focus moves into the drawer when `open` changes from `false` to `true`,
   * and captures the previously focused element for default return-focus on close.
   * Defaults to `true`. Set to `false` to manage focus-in manually via `ref.current.focus()`.
   *
   * - `trapFocus` - Whether keyboard focus is constrained to elements inside the drawer.
   * Defaults to `true` when `backdrop` is set, `false` otherwise.
   *
   * - `returnFocus` - Called instead of the default return-focus behavior when the drawer closes.
   * Use this to override where focus lands on close (e.g. a specific trigger element).
   * If omitted, focus returns to the element that was focused when the drawer opened.
   * If that element is no longer in the DOM, the behavior silently no-ops.
   *
   * Do not use this property when using drawers inside app layout.
   */
  focusBehavior?: DrawerProps.FocusBehavior;
}

export namespace DrawerProps {
  export interface I18nStrings {
    loadingText?: string;
    resizeHandleAriaLabel?: string;
    resizeHandleTooltipText?: string;
  }

  export type Position = 'static' | 'sticky' | 'absolute' | 'fixed';

  export type Placement = 'start' | 'end' | 'top' | 'bottom';

  export interface Offset {
    start?: number;
    end?: number;
    top?: number;
    bottom?: number;
  }

  export interface StickyOffset {
    top?: number;
    bottom?: number;
  }

  export interface CloseActionProps {
    ariaLabel?: string;
    disabled?: boolean;
    disabledReason?: React.ReactNode;
    iconName?: IconProps.Name;
    iconUrl?: string;
    iconSvg?: React.ReactNode;
    iconAlt?: string;
  }

  export interface CloseDetail {
    method: 'close-action' | 'backdrop-click' | 'escape';
  }

  export interface ResizeDetail {
    size: number;
  }

  export interface FocusBehavior {
    autoFocus?: boolean;
    trapFocus?: boolean;
    returnFocus?: () => void;
  }

  export interface Ref {
    /**
     * Moves focus to the drawer element. Use when `focusBehavior.autoFocus`
     * is disabled and you need to manage focus manually, or to focus a drawer, initially rendered
     * with `open=true`. The drawer with `role="presentation"` cannot be focused.
     */
    focus(): void;

    /**
     * Sets the drawer size programmatically. Fires the `onResize` event.
     */
    setSize(size: number): void;
  }
}
