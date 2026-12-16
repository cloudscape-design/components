// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { render } from '@testing-library/react';

import Autosuggest from '../../../lib/components/autosuggest';
import createWrapper from '../../../lib/components/test-utils/dom';

const mockScrollToIndex = jest.fn();
jest.mock('../../../lib/components/internal/hooks/use-virtual', () => {
  const actual = jest.requireActual('../../../lib/components/internal/hooks/use-virtual');
  return { ...actual, useVirtual: (props: any) => ({ ...actual.useVirtual(props), scrollToIndex: mockScrollToIndex }) };
});

test('does not scroll to the highlighted option while there are no options', () => {
  const { container } = render(
    <Autosuggest
      value=""
      onChange={() => {}}
      enteredTextLabel={() => ''}
      options={[]}
      statusType="loading"
      virtualScroll={true}
    />
  );
  const wrapper = createWrapper(container).findAutosuggest()!;
  wrapper.findNativeInput().focus();
  expect(wrapper.findDropdown().findOptions()).toHaveLength(0);
  expect(mockScrollToIndex).not.toHaveBeenCalled();
});
