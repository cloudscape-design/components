// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { act, createEvent, fireEvent, render } from '@testing-library/react';

import ButtonDropdown from '../../../lib/components/button-dropdown';
import createWrapper from '../../../lib/components/test-utils/dom';
import { KeyCode } from '../../internal/keycode';

const items = [
  { id: 'i1', text: 'item1' },
  { id: 'i2', text: 'item2' },
];

function renderOpenedWithMouse() {
  const { container } = render(<ButtonDropdown items={items} />);
  const wrapper = createWrapper(container).findButtonDropdown()!;
  fireEvent.mouseDown(wrapper.findNativeButton().getElement());
  act(() => wrapper.openDropdown());
  expect(wrapper.findOpenDropdown()).not.toBe(null);
  return wrapper;
}

// Since React 17, stopping the event in a React handler keeps it from the document-level focus-visible tracker.
// React 16 handles events on the document, so the tracker would still see it. Stopping the other document listeners
// as well gives React 16 the same behavior.
function pressEscape(element: HTMLElement) {
  const event = createEvent.keyDown(element, { keyCode: KeyCode.escape });
  event.stopPropagation = () => event.stopImmediatePropagation();
  act(() => void fireEvent(element, event));
}

afterEach(() => {
  document.body.removeAttribute('data-awsui-focus-visible');
});

describe('ButtonDropdown focus ring after Escape', () => {
  test('keeps the keyboard focus ring on when Escape closes a dropdown that was opened with the mouse', () => {
    const wrapper = renderOpenedWithMouse();
    expect(document.body).not.toHaveAttribute('data-awsui-focus-visible');

    pressEscape(wrapper.findOpenDropdown()!.getElement());

    expect(wrapper.findOpenDropdown()).toBe(null);
    expect(document.body).toHaveAttribute('data-awsui-focus-visible', 'true');
  });

  test('turns the keyboard focus ring off again on the next mouse down', () => {
    const wrapper = renderOpenedWithMouse();
    pressEscape(wrapper.findOpenDropdown()!.getElement());
    expect(document.body).toHaveAttribute('data-awsui-focus-visible', 'true');

    fireEvent.mouseDown(wrapper.findNativeButton().getElement());

    expect(document.body).not.toHaveAttribute('data-awsui-focus-visible');
  });
});
