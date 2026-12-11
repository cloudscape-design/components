// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import * as React from 'react';

import { ColumnLayoutProps } from '~components/column-layout';

import createPermutations from '../utils/permutations';
import { ColumnLayoutPermutations } from './permutations-utils';

const permutations = createPermutations<ColumnLayoutProps>([
  {
    variant: ['default'],
    borders: ['horizontal', 'vertical', 'all'],
    columns: [1, 2, 3, 4],
  },
  {
    variant: ['text-grid'],
    columns: [1, 2, 3, 4],
  },
]);

export default function ColumnLayoutPermutationsPage() {
  return <ColumnLayoutPermutations title="Column layout permutations" permutations={permutations} />;
}
