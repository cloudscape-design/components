// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';

import Multiselect from '../../../lib/components/multiselect';
import Popover from '../../../lib/components/popover';
import Select from '../../../lib/components/select';
import createWrapper from '../../../lib/components/test-utils/dom';

const options = [{ value: '1' }, { value: '2' }];

// A real outside click: mousedown, then the focus moves (which closes an open select or multiselect), then click.
function clickOutside() {
  act(() => {
    // Let the popover's "click inside" marker from previous interactions expire.
    jest.runOnlyPendingTimers();
  });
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

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('Popover with nested overlays', () => {
  test('closes on outside click when there are no open nested overlays', () => {
    render(<Popover content={<Select selectedOption={null} options={options} onChange={() => {}} />}>Trigger</Popover>);
    const popover = createWrapper().findPopover()!;
    popover.findTrigger().click();

    clickOutside();

    expect(popover.findContent()).toBe(null);
  });

  test.each([
    [
      'select',
      <Select key="select" selectedOption={null} options={options} onChange={() => {}} />,
      () => createWrapper().findPopover()!.findContent()!.findSelect()!,
    ],
    [
      'multiselect',
      <Multiselect key="multiselect" selectedOptions={[]} options={options} onChange={() => {}} />,
      () => createWrapper().findPopover()!.findContent()!.findMultiselect()!,
    ],
  ] as const)('outside click with open nested %s closes only its dropdown', (_, content, findControl) => {
    render(<Popover content={content}>Trigger</Popover>);
    const popover = createWrapper().findPopover()!;
    popover.findTrigger().click();
    findControl().openDropdown();
    expect(findControl().findDropdown().findOpenDropdown()).not.toBe(null);

    clickOutside();

    expect(findControl().findDropdown().findOpenDropdown()).toBe(null);
    expect(popover.findContent()).not.toBe(null);

    clickOutside();

    expect(popover.findContent()).toBe(null);
  });

  test('outside click with open nested popover closes only the nested popover', () => {
    render(
      <Popover
        header="Outer"
        content={
          <Popover header="Inner" content="Inner content">
            Inner trigger
          </Popover>
        }
      >
        Outer trigger
      </Popover>
    );
    const outer = createWrapper().findPopover()!;
    const findInner = () => createWrapper().findAllPopovers()[1];
    outer.findTrigger().click();
    findInner().findTrigger().click();
    expect(findInner().findContent()).not.toBe(null);

    clickOutside();

    expect(outer.findContent()).not.toBe(null);
    expect(findInner().findContent()).toBe(null);

    clickOutside();

    expect(outer.findContent()).toBe(null);
  });
});
