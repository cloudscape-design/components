// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import * as React from 'react';
import { render } from '@testing-library/react';

import * as baseComponentHooks from '../../../lib/components/internal/hooks/use-base-component';
import Steps, { StepsProps } from '../../../lib/components/steps';

const useBaseComponentSpy = jest.spyOn(baseComponentHooks, 'default');

beforeEach(() => useBaseComponentSpy.mockClear());

const step: StepsProps.Step = { header: 'Step', status: 'success' };

test.each<[string, StepsProps.Step[], boolean]>([
  ['no annotation', [step, step], false],
  ['annotation on one step', [step, { ...step, annotation: '10:00' }], true],
])('reports component metrics: %s', (_, steps, hasAnnotation) => {
  render(<Steps steps={steps} />);

  expect(useBaseComponentSpy).toHaveBeenCalledWith('Steps', {
    props: { orientation: 'vertical', connectorLines: 'visible' },
    metadata: { hasAnnotation },
  });
});
