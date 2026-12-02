// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { act, render } from '@testing-library/react';

import { useResizeObserver } from '@cloudscape-design/component-toolkit/internal';

import { calculatePosition } from '../../../lib/components/dropdown/dropdown-fit-handler';
import Dropdown from '../../../lib/components/dropdown/internal';
import DropdownWrapper from '../../../lib/components/test-utils/dom/internal/dropdown';

import styles from '../../../lib/components/dropdown/styles.css.js';

jest.mock('@cloudscape-design/component-toolkit/internal', () => {
  const actual = jest.requireActual('@cloudscape-design/component-toolkit/internal');
  return { ...actual, useResizeObserver: jest.fn(actual.useResizeObserver) };
});

jest.mock('../../../lib/components/dropdown/dropdown-fit-handler', () => {
  const actual = jest.requireActual('../../../lib/components/dropdown/dropdown-fit-handler');
  return { ...actual, calculatePosition: jest.fn(actual.calculatePosition) };
});

type ElementGetter = () => Element | null;
type ObserveCallback = () => void;

let anchorInlineSize = 100;

function mockPosition({ inlineSize, dropInlineStart = false }: { inlineSize: string; dropInlineStart?: boolean }) {
  (calculatePosition as jest.Mock).mockImplementation(() => [
    {
      dropBlockStart: false,
      dropInlineStart,
      blockSize: '300px',
      inlineSize,
      insetBlockStart: '0px',
      insetBlockEnd: '0px',
      insetInlineStart: dropInlineStart ? `-${inlineSize}` : `${anchorInlineSize}px`,
    },
    { insetBlockStart: 0, insetInlineStart: 0, inlineSize: anchorInlineSize, blockSize: 30 },
    Number.MAX_VALUE,
  ]);
}

function findObserver(element: Element | null): ObserveCallback | undefined {
  const calls = (useResizeObserver as jest.Mock).mock.calls as Array<[ElementGetter, ObserveCallback]>;
  for (let index = calls.length - 1; index >= 0; index--) {
    const [getElement, onObserve] = calls[index];
    if (typeof getElement === 'function' && element && getElement() === element) {
      return onObserve;
    }
  }
  return undefined;
}

function renderDropdown({ interior }: { interior: boolean }) {
  const { container } = render(
    <Dropdown trigger={<button>Group</button>} open={true} interior={interior} content={<div>Items</div>} />
  );
  const wrapper = new DropdownWrapper(container.querySelector<HTMLElement>(`.${DropdownWrapper.rootSelector}`)!);
  const anchor = wrapper.findTrigger().getElement();
  jest
    .spyOn(anchor, 'getBoundingClientRect')
    .mockImplementation(
      () => ({ width: anchorInlineSize, height: 30, top: 0, left: 0, right: anchorInlineSize, bottom: 30 }) as DOMRect
    );
  return { anchor, dropdown: wrapper.findOpenDropdown()!.getElement() };
}

describe('open interior dropdown whose anchor resizes', () => {
  beforeEach(() => {
    anchorInlineSize = 100;
    (useResizeObserver as jest.Mock).mockClear();
  });
  afterEach(() => {
    const actual = jest.requireActual('../../../lib/components/dropdown/dropdown-fit-handler');
    (calculatePosition as jest.Mock).mockImplementation(actual.calculatePosition);
  });

  test('moves to the new inline end of its anchor and keeps its width and attachment sides', () => {
    mockPosition({ inlineSize: '200px' });
    const { anchor, dropdown } = renderDropdown({ interior: true });
    expect(dropdown.style.insetInlineStart).toBe('100px');

    anchorInlineSize = 160;
    mockPosition({ inlineSize: '150px' });
    (calculatePosition as jest.Mock).mockClear();
    act(() => findObserver(anchor)!());

    expect(calculatePosition).toHaveBeenCalledTimes(1);
    const args = (calculatePosition as jest.Mock).mock.calls[0];
    expect(args[args.length - 1]).toEqual({ dropBlockStart: false, dropInlineStart: false });
    expect(dropdown.style.insetInlineStart).toBe('160px');
    expect(dropdown.style.inlineSize).toBe('200px');
    expect(dropdown).toHaveClass(styles['dropdown-drop-right']);
  });

  test('does not recalculate when the anchor size did not change', () => {
    mockPosition({ inlineSize: '200px' });
    const { anchor } = renderDropdown({ interior: true });
    (calculatePosition as jest.Mock).mockClear();
    act(() => findObserver(anchor)!());
    expect(calculatePosition).not.toHaveBeenCalled();
  });

  test('does not move when attached to the inline start of its anchor', () => {
    mockPosition({ inlineSize: '200px', dropInlineStart: true });
    const { anchor, dropdown } = renderDropdown({ interior: true });
    anchorInlineSize = 160;
    (calculatePosition as jest.Mock).mockClear();
    act(() => findObserver(anchor)!());
    expect(calculatePosition).not.toHaveBeenCalled();
    expect(dropdown.style.insetInlineStart).toBe('-200px');
  });

  test('does not observe the anchor of a dropdown that is not interior', () => {
    mockPosition({ inlineSize: '200px' });
    const { anchor } = renderDropdown({ interior: false });
    expect(findObserver(anchor)).toBeUndefined();
  });
});
