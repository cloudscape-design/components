// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import * as React from 'react';

import { ColumnLayoutProps } from '~components/column-layout';

import createPermutations from '../utils/permutations';
import { ColumnLayoutPermutations } from './permutations-utils';

const permutations = createPermutations<ColumnLayoutProps>([
  {
    variant: ['default'],
    columns: [5, 7],
  },
  {
    variant: ['text-grid'],
    columns: [5, 6],
  },
]);

export default function ColumnLayoutFlexiblePermutationsPage() {
  return (
    <ColumnLayoutPermutations title="Column layout permutations: more than 4 columns" permutations={permutations} />
  );
}
