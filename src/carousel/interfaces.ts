// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

import { BaseComponentProps } from '../types/base-component';
import { NonCancelableEventHandler } from '../types/events';

export interface CarouselProps extends BaseComponentProps {
  /**
   * Specifies the items to display. Each item has the following properties:
   * - `id` (string) - The item identifier. Pass it as `activeItemId` to show this item.
   * - `label` (string) - Accessible name of the item.
   * - `content` (ReactNode) - Main content of the item.
   */
  items: ReadonlyArray<CarouselProps.Item>;

  /**
   * Heading element of the carousel. Use the [header component](/components/header/).
   * The header also provides the accessible name of the carousel, so you don't need `ariaLabel` or `ariaLabelledby`.
   */
  header?: React.ReactNode;

  /**
   * The id of the first item on the current page.
   * If the item isn't the first on its page, the page that contains it is shown.
   * If no item has this id, the first page is shown.
   * If you set this property, you must also set an `onChange` handler to update it.
   */
  activeItemId?: string;

  /**
   * Called when the page changes, by the user or by automatic rotation.
   * The event `detail` contains the new `activeItemId`.
   */
  onChange?: NonCancelableEventHandler<CarouselProps.ChangeDetail>;

  /**
   * Determines the number of items per page for any interval of carousel width.
   * Each entry contains:
   * - `items` (number) - The number of items shown side by side.
   * - `minWidth` (number) - (Optional) The minimum carousel width, in pixels, for this entry.
   *
   * Defaults to `[{ items: 1 }]`.
   */
  itemsPerPage?: ReadonlyArray<CarouselProps.ItemsLayout>;

  /**
   * Determines where the controls are displayed:
   * * `bottom` - Below the items.
   * * `sides` - Previous and next beside the items; the other controls below the items.
   *
   * Defaults to `bottom`.
   */
  controlsPosition?: CarouselProps.ControlsPosition;

  /**
   * Determines how the pages are shown:
   * * `dots` - One dot per page.
   * * `numbers` - The current page and page count, for example "3 of 12".
   *
   * With more than 7 pages, `dots` display as `numbers`.
   * Defaults to `dots`.
   */
  pageIndicatorVariant?: CarouselProps.PageIndicatorVariant;

  /**
   * If set to `true`, next on the last page shows the first page, and previous on the first
   * page shows the last page. Otherwise, previous and next are disabled at the ends.
   * Defaults to `true`.
   */
  loop?: boolean;

  /**
   * If set to `true`, the carousel moves to the next page automatically and shows a play/pause button.
   * Rotation pauses while the pointer is over the carousel, and stops when the user moves
   * keyboard focus into it or presses pause.
   * Defaults to `false`.
   */
  autoRotate?: boolean;

  /**
   * Time, in milliseconds, each page is shown during automatic rotation. The minimum is 5000.
   * A lower value is raised to 5000 and logs a development warning.
   * Defaults to `5000`.
   */
  autoRotateInterval?: number;

  /**
   * Enabling this property makes the carousel fit the height of its parent element.
   * An item taller than the parent scrolls vertically.
   * Without this property, the carousel is as tall as its tallest item.
   */
  fitHeight?: boolean;

  /**
   * Use this function to announce page changes to screen reader users.
   * For example "Showing items 4 to 6 of 12" or "Item 2 of 5".
   * The function argument takes the following properties:
   * * `firstIndex` (number) - The index (1-based) of the first item on the page.
   * * `lastIndex` (number) - The index of the last item on the page.
   * * `totalItemsCount` (number) - The number of items.
   *
   * Without this function, the labels of the items on the page and the page position are announced,
   * for example "Item 3, 3 of 5". Page changes by automatic rotation aren't announced.
   */
  renderAriaLive?: (data: CarouselProps.LiveAnnouncement) => string;

  /**
   * An object containing all the necessary localized strings required by the component.
   * @i18n
   */
  i18nStrings?: CarouselProps.I18nStrings;

  /**
   * Adds an `aria-label` to the carousel.
   * Don't use `ariaLabel` and `ariaLabelledby` at the same time.
   */
  ariaLabel?: string;

  /**
   * Sets the `aria-labelledby` property on the carousel.
   * If there's a visible label element that you can reference, use this instead of `ariaLabel`.
   * Don't use `ariaLabel` and `ariaLabelledby` at the same time.
   */
  ariaLabelledby?: string;
}

export namespace CarouselProps {
  export type ControlsPosition = 'bottom' | 'sides';
  export type PageIndicatorVariant = 'dots' | 'numbers';

  export interface Item {
    id: string;
    label: string;
    content: React.ReactNode;
  }

  export interface ItemsLayout {
    items: number;
    minWidth?: number;
  }

  export interface ChangeDetail {
    activeItemId: string;
  }

  export interface LiveAnnouncement {
    firstIndex: number;
    lastIndex: number;
    totalItemsCount: number;
  }

  export interface I18nStrings {
    carouselAriaRoleDescription?: string;
    itemAriaRoleDescription?: string;
    previousButtonAriaLabel?: string;
    nextButtonAriaLabel?: string;
    pauseButtonAriaLabel?: string;
    playButtonAriaLabel?: string;
    pageIndicatorsAriaLabel?: string;
    pageIndicatorAriaLabel?: (pageNumber: number) => string;
    pagesCompactText?: (options: { currentPage: number; pagesCount: number }) => string;
  }
}
