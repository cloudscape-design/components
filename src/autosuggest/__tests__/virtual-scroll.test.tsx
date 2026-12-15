// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { render } from '@testing-library/react';

import Autosuggest, { AutosuggestProps } from '../../../lib/components/autosuggest';
import createWrapper from '../../../lib/components/test-utils/dom';

const mockScrollToIndex = jest.fn();
jest.mock('../../../lib/components/internal/hooks/use-virtual', () => {
  const actual = jest.requireActual('../../../lib/components/internal/hooks/use-virtual');
  return { ...actual, useVirtual: (props: any) => ({ ...actual.useVirtual(props), scrollToIndex: mockScrollToIndex }) };
});

const defaultProps: AutosuggestProps = {
  options: [
    { value: '1', label: 'One' },
    { value: '2', lang: 'Two' },
    { value: '3', lang: 'Three' },
  ],
  virtualScroll: true,
  enteredTextLabel: () => 'Use value',
  value: '',
  onChange: () => {},
};

function renderWithWrapper(ui: React.ReactElement) {
  const { container } = render(ui);
  return createWrapper(container).findAutosuggest()!;
}

describe('Virtual scroll support', () => {
  beforeEach(() => mockScrollToIndex.mockClear());

  test('should render plain virtual list', () => {
    const wrapper = renderWithWrapper(<Autosuggest {...defaultProps} />);
    wrapper.findNativeInput().focus();
    expect(wrapper.findDropdown().findOptions()).toHaveLength(3);
  });

  test('should render a subset of items in virtual list', () => {
    const wrapper = renderWithWrapper(
      <Autosuggest
        {...defaultProps}
        options={Array.from({ length: 100 }, (_, index) => ({ value: `Option ${index}` }))}
      />
    );
    wrapper.findNativeInput().focus();
    expect(wrapper.findDropdown().findOptions().length).toBeLessThan(100);
  });

  test('should render virtual list with groups', () => {
    const wrapper = renderWithWrapper(
      <Autosuggest
        {...defaultProps}
        options={[
          { label: 'Group 1', options: [{ value: '1' }, { value: '2' }] },
          { label: 'Group 2', options: [{ value: '3' }] },
        ]}
      />
    );
    wrapper.findNativeInput().focus();
    expect(wrapper.findDropdown().findOptions()).toHaveLength(3);
    expect(wrapper.findDropdown().findOptionInGroup(1, 1)).toBeTruthy();
    expect(wrapper.findDropdown().findOptionInGroup(2, 1)).toBeTruthy();
  });

  test('does not scroll to the highlighted option while there are no options', () => {
    // react-virtual retries a scroll in an animation frame. A retry queued for an empty list would scroll the list
    // down by one option as soon as the first items arrive.
    const wrapper = renderWithWrapper(<Autosuggest {...defaultProps} options={[]} statusType="loading" />);
    wrapper.findNativeInput().focus();
    expect(wrapper.findDropdown().findOptions()).toHaveLength(0);
    expect(mockScrollToIndex).not.toHaveBeenCalled();
  });

  test('should select an option in virtual list', () => {
    const onChange = jest.fn();
    const wrapper = renderWithWrapper(<Autosuggest {...defaultProps} onChange={event => onChange(event.detail)} />);
    wrapper.findNativeInput().focus();
    wrapper.selectSuggestionByValue('2');
    expect(onChange).toHaveBeenCalledWith({ value: '2' });
  });
});
