// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { useEffect } from 'react';

// Sets scroll padding to the scrolling element (`html` or `body`).
// This prevents the focused element to be hidden under the sticky headers.
//
// The padding is removed while the focus is inside the element matching `headerSelector`.
// The header is sticky, so a scroll target inside it (for example, the caret of a text input)
// can never move below the padding, and the browser keeps scrolling the page on every keystroke.
//
// `headerSelector` is optional because the app layout state can be loaded by a newer version
// of the implementation than the one that passes the props.
export function useGlobalScrollPadding(headerHeight: number, headerSelector?: string) {
  useEffect(() => {
    const scrollingElement = document.scrollingElement;
    if (!(scrollingElement instanceof HTMLElement)) {
      return;
    }

    const isInsideHeader = (target: EventTarget | null) => {
      if (!headerSelector || !(target instanceof Node)) {
        return false;
      }
      const header = document.querySelector(headerSelector);
      return !!header && header.contains(target);
    };

    const updateScrollPadding = (focusedElement: EventTarget | null) => {
      scrollingElement.style.scrollPaddingTop = isInsideHeader(focusedElement) ? '' : `${headerHeight}px`;
    };

    updateScrollPadding(document.activeElement);

    if (!headerSelector) {
      return;
    }

    // `focusout` runs before `focusin`, and its `relatedTarget` is the element that receives the focus,
    // or `null` when the focus leaves the page.
    const onFocusIn = (event: FocusEvent) => updateScrollPadding(event.target);
    const onFocusOut = (event: FocusEvent) => updateScrollPadding(event.relatedTarget);

    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, [headerHeight, headerSelector]);
}
