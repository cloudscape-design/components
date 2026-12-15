// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
'use client';
import React from 'react';

import useBaseComponent from '../internal/hooks/use-base-component';
import { applyDisplayName } from '../internal/utils/apply-display-name';
import { TopNavigationProps } from './interfaces';
import InternalTopNavigation from './internal';

export { TopNavigationProps };

export default function TopNavigation({
  utilities = [],
  visualContext = 'top-navigation',
  ...restProps
}: TopNavigationProps) {
  const baseComponentProps = useBaseComponent('TopNavigation', {
    props: { visualContext },
    metadata: { hasCustomContent: Boolean(restProps.children) },
  });
  return (
    <InternalTopNavigation {...baseComponentProps} utilities={utilities} visualContext={visualContext} {...restProps} />
  );
}

applyDisplayName(TopNavigation, 'TopNavigation');
