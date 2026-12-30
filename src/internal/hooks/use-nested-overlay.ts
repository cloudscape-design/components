// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';

interface NestedOverlayContextValue {
  /** Registers an open overlay and returns a function that unregisters it. */
  registerOpenOverlay: () => () => void;
}

/**
 * Connects overlays (popovers, dropdowns) rendered inside one another. Each open overlay registers
 * itself in the closest parent overlay, so that an outside click closes only the innermost overlay,
 * consistently with how the Escape key works.
 */
export const NestedOverlayContext = createContext<NestedOverlayContextValue | null>(null);

/**
 * @param open whether the overlay is currently open.
 * @param registerInParent whether the overlay counts as nested overlay for its parent overlay.
 *
 * @returns `contextValue` to be provided to the overlay content via `NestedOverlayContext`, and
 * `hadOpenNestedOverlayOnMouseDown` to check if an outside click must be ignored by this overlay,
 * because it closes an overlay nested inside it instead.
 */
export function useNestedOverlay(open: boolean, registerInParent = true) {
  const parentContext = useContext(NestedOverlayContext);
  useEffect(() => {
    if (open && registerInParent && parentContext) {
      return parentContext.registerOpenOverlay();
    }
  }, [open, registerInParent, parentContext]);

  const openNestedOverlaysCount = useRef(0);
  const contextValue = useMemo<NestedOverlayContextValue>(
    () => ({
      registerOpenOverlay: () => {
        openNestedOverlaysCount.current++;
        return () => {
          openNestedOverlaysCount.current--;
        };
      },
    }),
    []
  );

  // Nested overlays close as a reaction to the same gesture (e.g. on blur, which follows mousedown), so
  // the state is captured when the gesture starts: in the capture phase, before any other handler runs.
  const hadOpenNestedOverlayOnMouseDown = useRef(false);
  useEffect(() => {
    if (!open) {
      return;
    }
    const onMouseDown = () => {
      hadOpenNestedOverlayOnMouseDown.current = openNestedOverlaysCount.current > 0;
    };
    // Reset after the gesture, so that a click without a preceding mousedown is not affected.
    const onClick = () => {
      hadOpenNestedOverlayOnMouseDown.current = false;
    };
    window.addEventListener('mousedown', onMouseDown, true);
    window.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('mousedown', onMouseDown, true);
      window.removeEventListener('click', onClick);
      hadOpenNestedOverlayOnMouseDown.current = false;
    };
  }, [open]);

  return {
    contextValue,
    hadOpenNestedOverlayOnMouseDown: useCallback(() => hadOpenNestedOverlayOnMouseDown.current, []),
  };
}
