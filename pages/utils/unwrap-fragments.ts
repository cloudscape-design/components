// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

/**
 * Replaces a fragment among the children by the children of the fragment.
 * React 16 to 18 flatten fragments inside of components like ControlGroup and SpaceBetween, and React 19 does not,
 * so a page that passes fragments to them looks different in different React versions.
 * Unwrapping at render time keeps the permutation IDs, which are made from the fragments, as they are.
 */
export default function unwrapFragments(children: React.ReactNode): React.ReactNode {
  return React.Children.toArray(children).flatMap(child =>
    React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment
      ? React.Children.toArray(child.props.children)
      : [child]
  );
}
