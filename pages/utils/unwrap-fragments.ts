// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

// React 16 to 18 flatten fragments passed to ControlGroup and SpaceBetween, React 19 does not. Unwrapping them at render
// time renders the same in every version and keeps the permutation IDs, which are made from the fragments.
export default function unwrapFragments(children: React.ReactNode): React.ReactNode {
  return React.Children.toArray(children).flatMap(child =>
    React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment
      ? React.Children.toArray(child.props.children)
      : [child]
  );
}
