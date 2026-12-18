// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import { useState } from 'react';

import { DrawerProps } from '~components/drawer';

export function useResizableDrawerProps(resizable: boolean, initialSize?: number): Partial<DrawerProps> {
  const [size, setSize] = useState(initialSize ?? 290);
  if (!resizable) {
    return { size: initialSize };
  }
  return { resizable, size, onResize: ({ detail }) => setSize(detail.size) };
}
