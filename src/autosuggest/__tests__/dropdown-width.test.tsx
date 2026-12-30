// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { render } from '@testing-library/react';

import Autosuggest, { AutosuggestProps } from '../../../lib/components/autosuggest';
import customCssProps from '../../../lib/components/internal/generated/custom-css-properties';
import createWrapper from '../../../lib/components/test-utils/dom';
import { mockResizeObserver } from '../../__tests__/mock-resize-observer';

import inputStyles from '../../../lib/components/input/styles.css.js';

const resize = mockResizeObserver();

test('updates the expanded dropdown minimum width after switching token mode', () => {
  const control = (tokens?: AutosuggestProps.Token[]) => (
    <Autosuggest
      expandToViewport={true}
      value=""
      options={[{ value: 'us-east-1' }]}
      tokens={tokens}
      onChange={jest.fn()}
    />
  );
  const { container, rerender } = render(control());
  const wrapper = createWrapper(container).findAutosuggest()!;

  // Switching token mode remounts the input, so the element is looked up again on every call.
  function expectMinWidthAfterResize(width: number) {
    wrapper.focus();
    resize(wrapper.findNativeInput().getElement().closest(`.${inputStyles['input-container']}`)!, width);
    const dropdown = wrapper.findDropdown({ expandToViewport: true }).findOpenDropdown()!.getElement();
    expect(dropdown.style.getPropertyValue(customCssProps.dropdownDefaultMinWidth)).toBe(`${width}px`);
  }

  expectMinWidthAfterResize(300);
  rerender(control([{ value: 'eu-west-1' }]));
  expectMinWidthAfterResize(180);
  rerender(control());
  expectMinWidthAfterResize(240);
});
