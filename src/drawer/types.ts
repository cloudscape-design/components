// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import React from 'react';

/**
 * Visual position for the resize handle.
 */
export type HandlePosition = 'side-start' | 'side' | 'top' | 'bottom';

/**
 * Direction values for keyboard navigation.
 */
export type ResizeDirection = 'block-start' | 'block-end' | 'inline-start' | 'inline-end';

/**
 * Handlers returned by resize hooks.
 */
export interface ResizeHandlers {
  readonly onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => void;
  readonly onDirectionClick: (direction: ResizeDirection) => void;
  readonly onPointerDown: (event: React.PointerEvent<HTMLElement>) => void;
  readonly relativeSize: number;
}

/**
 * Parameters for resize hook initialization.
 */
export interface ResizeHookParams {
  readonly currentSize: number;
  readonly minSize: number;
  readonly maxSize: number;
  readonly panelRef: React.RefObject<HTMLDivElement>;
  readonly onResize: (newSize: number) => void;
}
