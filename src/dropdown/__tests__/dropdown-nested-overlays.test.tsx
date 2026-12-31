// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';

import Dropdown from '../../../lib/components/dropdown/internal';
import Select from '../../../lib/components/select';
import createWrapper from '../../../lib/components/test-utils/dom';

// A real outside click: mousedown, then the focus moves (which closes an open select), then click.
function clickOutside() {
  const outside = document.createElement('button');
  document.body.appendChild(outside);
  act(() => {
    fireEvent.mouseDown(outside);
    outside.focus();
    fireEvent.mouseUp(outside);
    fireEvent.click(outside);
  });
  outside.remove();
}

describe('Dropdown with nested overlays', () => {
  test('outside click with open nested select closes only the select', () => {
    const onOutsideClick = jest.fn();
    render(
      <Dropdown
        open={true}
        onOutsideClick={onOutsideClick}
        trigger={<button>Trigger</button>}
        content={<Select selectedOption={null} options={[{ value: '1' }]} onChange={() => {}} />}
      />
    );
    const select = createWrapper().findSelect()!;
    select.openDropdown();

    clickOutside();

    expect(select.findDropdown().findOpenDropdown()).toBe(null);
    expect(onOutsideClick).not.toHaveBeenCalled();

    clickOutside();

    expect(onOutsideClick).toHaveBeenCalledTimes(1);
  });

  test('outside click with open interior dropdown dismisses the parent dropdown', () => {
    const onOutsideClick = jest.fn();
    render(
      <Dropdown
        open={true}
        onOutsideClick={onOutsideClick}
        trigger={<button>Trigger</button>}
        content={<Dropdown open={true} interior={true} trigger={<button>Sub-menu</button>} content="Sub-menu items" />}
      />
    );

    clickOutside();

    expect(onOutsideClick).toHaveBeenCalledTimes(1);
  });

  test('click without a preceding mousedown is not affected by an earlier gesture', () => {
    const onOutsideClick = jest.fn();
    render(
      <Dropdown
        open={true}
        onOutsideClick={onOutsideClick}
        trigger={<button>Trigger</button>}
        content={<Select selectedOption={null} options={[{ value: '1' }]} onChange={() => {}} />}
      />
    );
    createWrapper().findSelect()!.openDropdown();
    clickOutside();
    expect(onOutsideClick).not.toHaveBeenCalled();

    act(() => {
      document.body.click();
    });

    expect(onOutsideClick).toHaveBeenCalledTimes(1);
  });
});
