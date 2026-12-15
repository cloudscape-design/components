// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

declare module '~mount' {
  import type React from 'react';

  /** Whether a page is rendered by the app when its chunk is loaded, instead of by Suspense. See the mount implementations. */
  export const RENDER_PAGE_AFTER_LOAD: boolean;
  export function mount(element: React.ReactElement, container: HTMLElement): void;
  export function unmount(container: Element): void;
}
