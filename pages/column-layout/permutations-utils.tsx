// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import * as React from 'react';

import ColumnLayout, { ColumnLayoutProps } from '~components/column-layout';

import { PermutationsPage } from '../app/templates';
import PermutationsView from '../utils/permutations-view';

function range(start: number, end: number) {
  const array = [];
  for (let i = start; i < end; i++) {
    array.push(i);
  }
  return array;
}

export function ColumnLayoutPermutations({
  title,
  permutations,
}: {
  title: string;
  permutations: ReadonlyArray<ColumnLayoutProps>;
}) {
  return (
    <PermutationsPage title={title}>
      <PermutationsView
        permutations={permutations}
        render={permutation => (
          <div>
            {range(0, (permutation.columns ?? 0) * 2).map(j => (
              <div key={j} style={{ margin: '1rem', border: '1px solid #000000' }}>
                <ColumnLayout {...permutation}>
                  {range(0, j + 1).map(k => (
                    <span key={k}>
                      {permutation.columns}-col {permutation.variant}, col #{k + 1}.
                    </span>
                  ))}
                </ColumnLayout>
              </div>
            ))}
          </div>
        )}
      />
    </PermutationsPage>
  );
}
