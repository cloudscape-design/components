// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import { RefObject, useCallback, useState } from 'react';

import { useResizeObserver } from '@cloudscape-design/component-toolkit/internal';

import { throttle } from '../internal/utils/throttle';

// Minimum scrollable space is the space other than the sticky content, for instance for a sticky footer it's the
// the space other than that, which would be drawer height minus footer height.
export const MINIMUM_SCROLLABLE_SPACE = 148;
const STICKY_STATE_CHECK_THROTTLE_DELAY = 100; // every tenth of a second

export function useStickyFooter({
  rootRef,
  drawerRef,
  footerRef,
  isPositioned = false,
}: {
  rootRef: RefObject<HTMLElement>;
  drawerRef: RefObject<HTMLElement>;
  footerRef: RefObject<HTMLElement>;
  // Positioned drawers are their own scroll container, so the drawer is measured instead of its parent.
  isPositioned?: boolean;
}) {
  const [isSticky, setIsSticky] = useState(true);

  const checkStickyState = throttle(
    useCallback(() => {
      if (!drawerRef?.current || !footerRef?.current) {
        return;
      }

      const drawerHeight = drawerRef.current.getBoundingClientRect().height;
      const parentHeight = rootRef?.current?.parentElement?.getBoundingClientRect().height;
      // A positioned drawer is its own scroll container; a static drawer can also be cut off by its parent.
      const effectiveHeight = isPositioned ? drawerHeight : Math.min(parentHeight ?? drawerHeight, drawerHeight);

      const footerHeight = footerRef.current.getBoundingClientRect().height;

      const scrollableHeight = effectiveHeight - footerHeight;
      const hasEnoughSpace = scrollableHeight >= MINIMUM_SCROLLABLE_SPACE;

      setIsSticky(hasEnoughSpace);
    }, [rootRef, footerRef, drawerRef, isPositioned]),
    STICKY_STATE_CHECK_THROTTLE_DELAY
  );

  useResizeObserver(
    () => (isPositioned ? drawerRef?.current : rootRef?.current?.parentElement) ?? null,
    checkStickyState
  );

  return { isSticky };
}
