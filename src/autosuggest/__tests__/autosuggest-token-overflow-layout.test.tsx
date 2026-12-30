// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useState } from 'react';
import { act, render } from '@testing-library/react';

import Autosuggest from '../../../lib/components/autosuggest';
import createWrapper from '../../../lib/components/test-utils/dom';

const tokenWidth = 100;
const overflowTriggerWidth = 30;
const inputPreferredWidth = 40;
const fieldPaddingWidth = 20; // Space in the field that neither the tokens nor the input take.
const tokenValues = ['us-east-1', 'eu-west-1', 'ap-southeast-1', 'ca-central-1'];

let containerWidth = 0;
let reportedFieldWidth: number | null = null;
const observerCallbacks = new Map<Element, ResizeObserverCallback>();
const originalResizeObserver = window.ResizeObserver;

function findAutosuggest() {
  return createWrapper().findAutosuggest()!;
}

function getNativeInput() {
  return findAutosuggest().findNativeInput().getElement();
}

// The elements that are as wide as the field: the field itself and the wrappers around it.
function isFieldOrWrapper(element: Element) {
  return findAutosuggest().getElement().contains(element) && element.contains(getNativeInput());
}

// The measurement copy of the tokens is hidden from assistive technologies with `inert`.
function isMeasurementChild(element: HTMLElement) {
  return (element.parentElement as { inert?: boolean } | null)?.inert === true;
}

// The width the visible tokens and the overflow trigger need: each takes a fixed width.
function getTokensContentWidth(within?: Element) {
  const tokens = findAutosuggest()
    .findVisibleTokens()
    .map(token => token.getElement());
  const trigger = findAutosuggest().findOverflowTrigger()?.getElement();
  const isWithin = (element: Element) => !within || within.contains(element);
  return tokens.filter(isWithin).length * tokenWidth + (trigger && isWithin(trigger) ? overflowTriggerWidth : 0);
}

// Sizes the field like a shrink-to-fit box in a container: as wide as its content or the width reserved
// for all the tokens, whichever is larger, but not wider than the container.
function getFieldWidth() {
  const contentWidth = fieldPaddingWidth + getTokensContentWidth() + inputPreferredWidth;
  const reserve = Array.from(findAutosuggest().getElement().querySelectorAll<HTMLElement>('*')).find(
    element => element.style.gridTemplateColumns
  );
  const reservedWidth = reserve ? parseFloat(reserve.style.gridTemplateColumns.split(',')[1]) : 0;
  return Math.min(containerWidth, Math.max(contentWidth, reservedWidth));
}

// The tokens shrink to leave the input its minimum width, and the input takes the rest.
function getTokensWidth(within: Element) {
  const maxWidth = Math.max(0, getFieldWidth() - fieldPaddingWidth - inputPreferredWidth);
  return Math.min(getTokensContentWidth(within), maxWidth);
}

function mockDimensions() {
  jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
    if (!findAutosuggest()?.getElement().contains(this)) {
      return 0;
    }
    if (isMeasurementChild(this)) {
      return tokenValues.includes(this.textContent!) ? tokenWidth : overflowTriggerWidth;
    }
    if (this.tagName === 'INPUT') {
      return Math.max(
        inputPreferredWidth,
        getFieldWidth() - fieldPaddingWidth - getTokensWidth(findAutosuggest().getElement())
      );
    }
    return getTokensWidth(this);
  });
  const getBoundingClientRect = Element.prototype.getBoundingClientRect;
  jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const rect = getBoundingClientRect.call(this);
    return findAutosuggest() && isFieldOrWrapper(this) ? { ...rect, width: getFieldWidth() } : rect;
  });
  const getComputedStyle = window.getComputedStyle;
  jest.spyOn(window, 'getComputedStyle').mockImplementation(element => {
    const style = getComputedStyle(element);
    const overrides: Record<string, string> =
      element.tagName === 'INPUT' ? { flexBasis: `${inputPreferredWidth}px` } : {};
    return new Proxy(style, { get: (target, prop: string) => overrides[prop] ?? (target as any)[prop] });
  });
}

function mockResizeObserver() {
  window.ResizeObserver = class {
    constructor(private callback: ResizeObserverCallback) {}
    observe(target: Element) {
      observerCallbacks.set(target, this.callback);
    }
    unobserve() {}
    disconnect() {}
  };
}

// Reports the field width to the component until it stops changing, as the browser's resize observer does.
function settleLayout() {
  for (let pass = 0; pass < 10; pass++) {
    const fieldWidth = getFieldWidth();
    if (fieldWidth === reportedFieldWidth) {
      return;
    }
    reportedFieldWidth = fieldWidth;
    observerCallbacks.forEach((callback, element) => {
      if (isFieldOrWrapper(element)) {
        const size = [{ inlineSize: fieldWidth, blockSize: 0 }];
        act(() => {
          callback(
            [{ target: element, borderBoxSize: size, contentBoxSize: size } as unknown as ResizeObserverEntry],
            {} as ResizeObserver
          );
        });
      }
    });
  }
  throw new Error('The layout did not settle');
}

function setContainerWidth(width: number) {
  containerWidth = width;
  settleLayout();
}

function TokenModeAutosuggest() {
  const [value, setValue] = useState('');
  const [tokens, setTokens] = useState(tokenValues.map(tokenValue => ({ value: tokenValue })));
  return (
    <Autosuggest
      value={value}
      tokens={tokens}
      options={[]}
      ariaLabel="Regions"
      i18nStrings={{ tokenOverflowAriaLabel: count => `${count} more` }}
      onChange={event => {
        setValue(event.detail.value);
        setTokens([...(event.detail.tokens ?? [])]);
      }}
    />
  );
}

beforeEach(() => {
  containerWidth = 700;
  reportedFieldWidth = null;
  observerCallbacks.clear();
  mockDimensions();
  mockResizeObserver();
});

afterEach(() => {
  jest.restoreAllMocks();
  window.ResizeObserver = originalResizeObserver;
});

describe('Autosuggest token overflow when the available space changes', () => {
  test('collapses the tokens that do not fit and shows them again when the space grows', () => {
    const { container } = render(<TokenModeAutosuggest />);
    const wrapper = createWrapper(container).findAutosuggest()!;
    settleLayout();
    expect(wrapper.findVisibleTokens()).toHaveLength(4);
    expect(wrapper.findOverflowTrigger()).toBeNull();

    setContainerWidth(300);
    expect(wrapper.findVisibleTokens()).toHaveLength(2);
    expect(wrapper.findOverflowTrigger()!.getElement()).toHaveTextContent('+2');

    setContainerWidth(700);
    expect(wrapper.findVisibleTokens()).toHaveLength(4);
    expect(wrapper.findOverflowTrigger()).toBeNull();
  });
});
