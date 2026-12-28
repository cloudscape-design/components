// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useRef } from 'react';

import { useSingleTabStopNavigation } from '@cloudscape-design/component-toolkit/internal';

import { useComplexContentElement } from '~components/internal/components/interactive-grid-content/complex-content-scope';

// Native elements connected to the container the way Cloudscape components are.

export function GridButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const ref = useRef<HTMLButtonElement>(null);
  const { tabIndex } = useSingleTabStopNavigation(ref);
  return <button ref={ref} tabIndex={tabIndex} {...props} />;
}

export function GridLink(props: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  const ref = useRef<HTMLAnchorElement>(null);
  const { tabIndex } = useSingleTabStopNavigation(ref);
  return <a ref={ref} tabIndex={tabIndex} {...props} />;
}

// A native input uses the arrow keys itself, so it only takes part inside an InteractiveGridContent.
export function GridInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const ref = useRef<HTMLInputElement>(null);
  const { tabIndex } = useComplexContentElement(ref);
  return <input ref={ref} tabIndex={tabIndex} {...props} />;
}
