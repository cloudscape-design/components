// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { useEffect, useState } from 'react';

import { getLayoutForWidth } from '../internal/utils/responsive-layout';
import { CarouselProps } from './interfaces';

// With more pages than this, the `dots` variant displays as `numbers`.
export const MAX_DOTS = 7;

// The minimum gives users time to read each page.
export const MIN_AUTO_ROTATE_INTERVAL = 5000;

export const DEFAULT_AUTO_ROTATE_INTERVAL = 5000;

// setTimeout runs its callback almost at once for delays above 2^31 - 1 milliseconds.
export const MAX_AUTO_ROTATE_INTERVAL = 2147483647;

export const DEFAULT_ITEMS_PER_PAGE: ReadonlyArray<CarouselProps.ItemsLayout> = [{ items: 1 }];

function normalizeItemsCount(items: number): number {
  return Number.isFinite(items) ? Math.max(1, Math.floor(items)) : 1;
}

// Same rules as Cards `cardsPerRow`: the entry with the largest `minWidth` that fits the width wins.
export function getItemsPerPage(width: number, config: ReadonlyArray<CarouselProps.ItemsLayout>): number {
  return normalizeItemsCount(getLayoutForWidth(width, config)?.items ?? 1);
}

export function groupIntoPages<T>(items: ReadonlyArray<T>, itemsPerPage: number): T[][] {
  const size = normalizeItemsCount(itemsPerPage);
  const pages: T[][] = [];
  for (let start = 0; start < items.length; start += size) {
    pages.push(items.slice(start, start + size));
  }
  return pages;
}

// The page that contains the item. Falls back to the first page when no item has this id.
export function getPageIndex(
  items: ReadonlyArray<CarouselProps.Item>,
  activeItemId: string | undefined,
  itemsPerPage: number
): number {
  const itemIndex = activeItemId === undefined ? -1 : items.findIndex(item => item.id === activeItemId);
  return itemIndex === -1 ? 0 : Math.floor(itemIndex / normalizeItemsCount(itemsPerPage));
}

export function getAutoRotateInterval(requested: number): number {
  if (!Number.isFinite(requested)) {
    return DEFAULT_AUTO_ROTATE_INTERVAL;
  }
  return Math.min(Math.max(requested, MIN_AUTO_ROTATE_INTERVAL), MAX_AUTO_ROTATE_INTERVAL);
}

// Returns the page to go to, or null when there is no such page (previous on the first page without loop).
export function getTargetPage(index: number, pagesCount: number, loop: boolean): number | null {
  if (pagesCount === 0) {
    return null;
  }
  if (index >= 0 && index < pagesCount) {
    return index;
  }
  return loop ? ((index % pagesCount) + pagesCount) % pagesCount : null;
}

// Returns true while the browser tab is in the background.
export function usePageHidden() {
  const [isHidden, setIsHidden] = useState(() => typeof document !== 'undefined' && document.hidden);
  useEffect(() => {
    const onChange = () => setIsHidden(document.hidden);
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return isHidden;
}
