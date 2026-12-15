// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import * as React from 'react';
import { render } from '@testing-library/react';

import * as baseComponentHooks from '../../../lib/components/internal/hooks/use-base-component';
import TopNavigation, { TopNavigationProps } from '../../../lib/components/top-navigation';

const useBaseComponentSpy = jest.spyOn(baseComponentHooks, 'default');

beforeEach(() => useBaseComponentSpy.mockClear());

const identity: TopNavigationProps.Identity = { href: '#', title: 'Service' };

test.each<[string, Partial<TopNavigationProps>, object, object]>([
  ['defaults', {}, { visualContext: 'top-navigation' }, { hasCustomContent: false }],
  ['visual context none', { visualContext: 'none' }, { visualContext: 'none' }, { hasCustomContent: false }],
  ['custom content', { children: <div>Custom</div> }, { visualContext: 'top-navigation' }, { hasCustomContent: true }],
])('reports component metrics: %s', (_, topNavigationProps, expectedProps, expectedMetadata) => {
  render(<TopNavigation identity={identity} {...topNavigationProps} />);

  expect(useBaseComponentSpy).toHaveBeenCalledWith('TopNavigation', {
    props: expectedProps,
    metadata: expectedMetadata,
  });
});
