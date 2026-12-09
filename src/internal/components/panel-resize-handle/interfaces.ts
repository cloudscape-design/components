// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

export type ResizePosition = 'side-start' | 'side' | 'top' | 'bottom';

export interface SizeControlProps {
  position: ResizePosition;
  panelRef?: React.RefObject<HTMLDivElement>;
  handleRef?: React.RefObject<HTMLDivElement>;
  onResize: (newSize: number) => void;
}
