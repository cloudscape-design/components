// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { render } from '@testing-library/react';

import customCssProps from '../../../lib/components/internal/generated/custom-css-properties';
import Multiselect from '../../../lib/components/multiselect';
import Select from '../../../lib/components/select';
import createWrapper from '../../../lib/components/test-utils/dom';
import { mockResizeObserver } from '../../__tests__/mock-resize-observer';

const resize = mockResizeObserver();

test.each(['Select', 'Multiselect'])(
  '%s updates the expanded dropdown minimum width after adding or removing an inline label',
  component => {
    const control = (inlineLabelText?: string) =>
      component === 'Select' ? (
        <Select expandToViewport={true} inlineLabelText={inlineLabelText} selectedOption={null} onChange={jest.fn()} />
      ) : (
        <Multiselect expandToViewport={true} inlineLabelText={inlineLabelText} selectedOptions={[]} />
      );
    const { container, rerender } = render(control());
    const root = createWrapper(container);
    const wrapper = component === 'Select' ? root.findSelect()! : root.findMultiselect()!;
    wrapper.openDropdown();

    function expectMinWidthAfterResize(width: number) {
      resize(wrapper.findTrigger().getElement(), width);
      const dropdown = wrapper.findDropdown({ expandToViewport: true }).findOpenDropdown()!.getElement();
      expect(dropdown.style.getPropertyValue(customCssProps.dropdownDefaultMinWidth)).toBe(`${width}px`);
    }

    expectMinWidthAfterResize(300);
    rerender(control('Choose an option'));
    expectMinWidthAfterResize(180);
    rerender(control());
    expectMinWidthAfterResize(240);
    expectMinWidthAfterResize(0);
  }
);
