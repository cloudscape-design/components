// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import { RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';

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
  // Positioned drawers scroll themselves. In-flow drawers can be clipped by the parent's height.
  isPositioned?: boolean;
}) {
  const [isSticky, setIsSticky] = useState(true);
  const containerHeight = useRef<number | null>(null);
  const getScrollContainer = useCallback(
    () => (isPositioned ? drawerRef.current : rootRef?.current?.parentElement) ?? null,
    [drawerRef, rootRef, isPositioned]
  );
  // In-flow drawers can change height without resizing their parent. Positioned drawers are already observed.
  const getInFlowDrawer = useCallback(() => (isPositioned ? null : drawerRef.current), [drawerRef, isPositioned]);
  const checkStickyState = useMemo(
    () =>
      throttle((availableHeight: number) => {
        if (!drawerRef.current || !footerRef.current) {
          return;
        }

        const effectiveHeight = Math.min(availableHeight, drawerRef.current.getBoundingClientRect().height);
        setIsSticky(effectiveHeight - footerRef.current.getBoundingClientRect().height >= MINIMUM_SCROLLABLE_SPACE);
      }, STICKY_STATE_CHECK_THROTTLE_DELAY),
    [drawerRef, footerRef]
  );

  useResizeObserver(getScrollContainer, entry => {
    containerHeight.current = entry.borderBoxHeight;
    checkStickyState(entry.borderBoxHeight);
  });
  const recheckStickyState = () => {
    if (containerHeight.current !== null) {
      checkStickyState(containerHeight.current);
    }
  };
  useResizeObserver(getInFlowDrawer, recheckStickyState);
  useResizeObserver(footerRef, recheckStickyState);
  useEffect(() => () => checkStickyState.cancel(), [checkStickyState]);

  return { isSticky };
}
