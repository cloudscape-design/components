// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import React, { useCallback, useEffect, useRef, useState } from 'react';

import {
  getIsRtl,
  getLogicalBoundingClientRect,
  getLogicalClientX,
  useResizeObserver,
} from '@cloudscape-design/component-toolkit/internal';

import handleKey from '../internal/utils/handle-key';
import { getLimitedValue } from '../split-panel/utils/size-utils';
import { DrawerProps } from './interfaces';
import { HandlePosition, ResizeDirection, ResizeHandlers, ResizeHookParams } from './types';

import sharedStyles from '../app-layout/resize/styles.css.js';

export const KEYBOARD_RESIZE_STEP = 10;
const KEYBOARD_MULTIPLE_STEP = 60;

export function getVisualHandlePosition(placement: DrawerProps.Placement): HandlePosition {
  switch (placement) {
    case 'start':
      return 'side-start';
    case 'end':
      return 'side';
    case 'top':
      return 'top';
    case 'bottom':
      return 'bottom';
  }
}

type ResizeClass = 'side' | 'bottom';

function addResizeClasses(doc: Document, resizeClass: ResizeClass): void {
  doc.body.classList.add(sharedStyles['resize-active']);
  doc.body.classList.add(sharedStyles[`resize-${resizeClass}`]);
}

function removeResizeClasses(doc: Document, resizeClass: ResizeClass): void {
  doc.body.classList.remove(sharedStyles['resize-active']);
  doc.body.classList.remove(sharedStyles[`resize-${resizeClass}`]);
}

function getResizeClass(placement: DrawerProps.Placement): ResizeClass {
  return placement === 'start' || placement === 'end' ? 'side' : 'bottom';
}

// The sign of the size change when the handle moves towards the inline or block end.
function getGrowDirection(placement: DrawerProps.Placement) {
  return placement === 'end' || placement === 'bottom' ? -1 : 1;
}

// The pointer position along the resize axis, in logical coordinates.
function getPointerPosition(
  event: PointerEvent | React.PointerEvent,
  placement: DrawerProps.Placement,
  panel: HTMLElement
) {
  return placement === 'start' || placement === 'end'
    ? getLogicalClientX(event, getIsRtl(panel)) || 0
    : event.clientY || 0;
}

interface UseDrawerResizeParams extends ResizeHookParams {
  placement: DrawerProps.Placement;
  onResizeStart?: () => void;
  onResizeEnd?: () => void;
}

export function useDrawerResize({
  placement,
  currentSize,
  minSize,
  maxSize,
  panelRef,
  onResize,
  onResizeStart,
  onResizeEnd,
}: UseDrawerResizeParams): ResizeHandlers {
  const resizeClass = getResizeClass(placement);

  // Keep stable refs to avoid stale closures in pointer listeners
  const stateRef = useRef({ placement, currentSize, minSize, maxSize, onResize, onResizeStart, onResizeEnd });
  stateRef.current = { placement, currentSize, minSize, maxSize, onResize, onResizeStart, onResizeEnd };

  const cleanupRef = useRef<{ move: ((e: PointerEvent) => void) | null; up: (() => void) | null }>({
    move: null,
    up: null,
  });

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      const panel = panelRef.current;
      if (!panel) {
        return;
      }
      // The size follows the pointer's movement since the drag started. Static drawers are not anchored to their
      // edge, so a size derived from the anchored edge's position would feed back as the drawer grows.
      const startPlacement = stateRef.current.placement;
      const startPosition = getPointerPosition(event, startPlacement, panel);
      const isSide = startPlacement === 'start' || startPlacement === 'end';
      const startSize = getLogicalBoundingClientRect(panel)[isSide ? 'inlineSize' : 'blockSize'];
      const doc = panel.ownerDocument;
      const { move: prevMove, up: prevUp } = cleanupRef.current;
      if (prevMove) {
        doc.removeEventListener('pointermove', prevMove);
      }
      if (prevUp) {
        doc.removeEventListener('pointerup', prevUp);
      }

      stateRef.current.onResizeStart?.();
      addResizeClasses(doc, resizeClass);

      const handleMove = (event: PointerEvent) => {
        if (!panelRef.current) {
          return;
        }
        const { placement: place, minSize: min, maxSize: max, onResize: resize } = stateRef.current;
        const delta = getPointerPosition(event, place, panelRef.current) - startPosition;
        const newSize = startSize + delta * getGrowDirection(place);
        if (max >= min && newSize > 0) {
          resize(getLimitedValue(min, newSize, max));
        }
      };

      const handleUp = () => {
        removeResizeClasses(doc, resizeClass);
        doc.removeEventListener('pointermove', handleMove);
        doc.removeEventListener('pointerup', handleUp);
        cleanupRef.current = { move: null, up: null };
        stateRef.current.onResizeEnd?.();
      };

      cleanupRef.current = { move: handleMove, up: handleUp };
      doc.addEventListener('pointermove', handleMove);
      doc.addEventListener('pointerup', handleUp);
    },
    [panelRef, resizeClass]
  );

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLElement>) => {
      const { placement: place, minSize: min, maxSize: max, onResize: resize, onResizeEnd: end } = stateRef.current;
      const isSide = place === 'start' || place === 'end';
      const currentPanelSize = isSide ? (panelRef.current?.clientWidth ?? 0) : (panelRef.current?.clientHeight ?? 0);

      const step = (delta: number) => {
        event.preventDefault();
        resize(getLimitedValue(min, currentPanelSize + delta, max));
        end?.();
      };

      const growDir = getGrowDirection(place);

      handleKey(event, {
        onBlockStart: () => step(-KEYBOARD_RESIZE_STEP * growDir),
        onBlockEnd: () => step(KEYBOARD_RESIZE_STEP * growDir),
        onInlineStart: () => step(-KEYBOARD_RESIZE_STEP * growDir),
        onInlineEnd: () => step(KEYBOARD_RESIZE_STEP * growDir),
        onPageUp: () => step(-KEYBOARD_MULTIPLE_STEP * growDir),
        onPageDown: () => step(KEYBOARD_MULTIPLE_STEP * growDir),
        onHome: () => {
          event.preventDefault();
          resize(max);
          end?.();
        },
        onEnd: () => {
          event.preventDefault();
          resize(min);
          end?.();
        },
      });
    },
    [panelRef]
  );

  const onDirectionClick = useCallback(
    (direction: ResizeDirection) => {
      const { placement: place, minSize: min, maxSize: max, onResize: resize, onResizeEnd: end } = stateRef.current;
      const isSide = place === 'start' || place === 'end';
      const currentPanelSize = isSide ? (panelRef.current?.clientWidth ?? 0) : (panelRef.current?.clientHeight ?? 0);
      const growDir = getGrowDirection(place);

      const delta =
        direction === 'block-end' || direction === 'inline-end'
          ? KEYBOARD_RESIZE_STEP * growDir
          : -KEYBOARD_RESIZE_STEP * growDir;

      resize(getLimitedValue(min, currentPanelSize + delta, max));
      end?.();
    },
    [panelRef]
  );

  const clampedSize = getLimitedValue(minSize, currentSize, maxSize);
  const relativeSize = maxSize > minSize ? ((clampedSize - minSize) / (maxSize - minSize)) * 100 : 0;

  return { onKeyDown, onDirectionClick, onPointerDown, relativeSize };
}

// The default maximum size: the containing block's size for absolute drawers, and the viewport's otherwise.
// The parent of a static or sticky drawer is often sized by its content, which includes the drawer itself.
export function useContainerSize({
  enabled,
  position,
  placement,
  panelRef,
}: {
  enabled: boolean;
  position: DrawerProps.Position;
  placement: DrawerProps.Placement;
  panelRef: React.RefObject<HTMLElement>;
}): number | undefined {
  const [size, setSize] = useState<number>();
  const isHorizontal = placement === 'start' || placement === 'end';
  const isAbsolute = position === 'absolute';

  useResizeObserver(
    () => (enabled && isAbsolute ? (panelRef.current?.offsetParent ?? null) : null),
    entry => setSize(isHorizontal ? entry.contentBoxWidth : entry.contentBoxHeight)
  );

  useEffect(() => {
    if (!enabled || isAbsolute) {
      return;
    }
    const update = () => setSize(isHorizontal ? window.innerWidth : window.innerHeight);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [enabled, isAbsolute, isHorizontal]);

  return size;
}
