// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';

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

afterEach(() => {
  jest.restoreAllMocks();
  document.body.removeAttribute('data-awsui-focus-visible');
});

describe('ButtonDropdown focus ring after Escape', () => {
  // Since React 17, a React handler that calls `event.stopPropagation()` stops the native event at the React root, and
  // the document-level focus-visible tracker never sees the key. React 16 listens on the document itself, so the
  // tracker still sees it. This makes the stop reach the other document listeners, as it does on React 17 and newer.
  beforeEach(() => {
    jest.spyOn(Event.prototype, 'stopPropagation').mockImplementation(function (this: Event) {
      this.stopImmediatePropagation();
    });
  });

  test('keeps the keyboard focus ring on when Escape closes a dropdown that was opened with the mouse', () => {
    const wrapper = renderOpenedWithMouse();
    expect(document.body).not.toHaveAttribute('data-awsui-focus-visible');

    act(() => wrapper.findOpenDropdown()!.keydown(KeyCode.escape));

    expect(wrapper.findOpenDropdown()).toBe(null);
    expect(document.body).toHaveAttribute('data-awsui-focus-visible', 'true');
  });

  test('turns the keyboard focus ring off again on the next mouse down', () => {
    const wrapper = renderOpenedWithMouse();
    act(() => wrapper.findOpenDropdown()!.keydown(KeyCode.escape));
    expect(document.body).toHaveAttribute('data-awsui-focus-visible', 'true');

    fireEvent.mouseDown(wrapper.findNativeButton().getElement());

    expect(document.body).not.toHaveAttribute('data-awsui-focus-visible');
  });
});
