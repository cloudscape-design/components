// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

import ControlGroup, { ControlGroupProps } from '~components/control-group';

import { PermutationsPage } from '../app/templates';
import createPermutations from '../utils/permutations';
import PermutationsView from '../utils/permutations-view';
import {
  autosuggest,
  autosuggestTokens,
  controls,
  DirectionSettings,
  input,
  multiselect,
  segmentedControl,
  select,
  useControlGroupDirection,
} from './common';

const permutations = createPermutations<ControlGroupProps>([
  {
    children: [
      input,
      autosuggest,
      segmentedControl,
      select,
      multiselect,
      controls(input, select),
      controls(input, segmentedControl),
      controls(autosuggest, select),
      controls(autosuggest, segmentedControl),
      controls(select, multiselect),
      controls(multiselect, select),
      controls(input, select, input),
      controls(autosuggest, select, autosuggest),
      controls(input, multiselect, input),
      controls(autosuggest, multiselect, autosuggest),
      autosuggestTokens,
      controls(autosuggestTokens, select),
      controls(select, autosuggestTokens),
      controls(select, autosuggestTokens, select),
    ],
  },
]);

export default function ControlGroupPermutations() {
  const { direction, setDirection } = useControlGroupDirection();

  return (
    <PermutationsPage
      title="Control group permutations"
      i18n={{}}
      settings={<DirectionSettings direction={direction} setDirection={setDirection} />}
    >
      <PermutationsView
        permutations={permutations}
        render={permutation => <ControlGroup {...permutation} direction={direction} />}
      />
    </PermutationsPage>
  );
}
