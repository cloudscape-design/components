// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import React from 'react';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import { createRoot, Root } from 'react-dom/client';

console.log(`Using React ${React.version}`);

// Suspense in React 18 and later commits a lazy page up to 300 ms after its chunk loads, when the images of the page are
// already loaded. React 16 commits it in the same task. Components that measure on mount (the top navigation) then
// render differently, so the page is rendered when its chunk loads instead.
export const RENDER_PAGE_AFTER_LOAD = true;

const mountedRoots = new WeakMap<HTMLElement, Root>();
const unmountingTasks = new WeakMap<HTMLElement, number>();

export function mount(element: React.ReactElement, container: HTMLElement) {
  // If we attempt to mount a root immediately after the unmount was called, we cancel
  // the unmount instead, and reuse the available root but with new React content.
  const taskId = unmountingTasks.get(container);
  if (taskId !== null) {
    clearTimeout(taskId);
    unmountingTasks.delete(container);
  }
  let root = mountedRoots.get(container);
  if (!root) {
    root = createRoot(container);
    mountedRoots.set(container, root);
  }
  root.render(element);
}

export function unmount(container: HTMLElement) {
  const root = mountedRoots.get(container);
  if (!root) {
    return;
  }

  // Force React content unmount.
  root.render(null);

  // Defer root unmount to avoid unmounting during another root's commit.
  const taskId = window.setTimeout(() => {
    try {
      root.unmount();
    } finally {
      mountedRoots.delete(container);
      unmountingTasks.delete(container);
    }
  }, 0);
  unmountingTasks.set(container, taskId);
}
