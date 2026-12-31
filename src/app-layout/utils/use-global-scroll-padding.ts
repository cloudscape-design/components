// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { useEffect } from 'react';

// Sets scroll padding to the scrolling element (`html` or `body`).
// This prevents the focused element to be hidden under the sticky headers.
//

//
// `headerSelector` is optional because the app layout state can be loaded by a newer version
// of the implementation than the one that passes the props.
export function useGlobalScrollPadding(headerHeight: number, headerSelector?: string) {
  useEffect(() => {
    const scrollingElement = document.scrollingElement as HTMLElement | null;
    if (!scrollingElement) {
      return;
    }

    // Remove padding if the focus is inside the element matching `headerSelector`. When typing in an
    // input positioned inside a `position: sticky` header, Chrome scrolls on every keystroke if
    // scroll-padding-top is set on the document, so we temporarily remove it.
    const updateScrollPadding = (focusedElement: Node | null) => {
      let isFocusInsideHeader = false;
      if (headerSelector) {
        const header = document.querySelector(headerSelector);
        isFocusInsideHeader = !!header && header.contains(focusedElement);
      }
      scrollingElement.style.scrollPaddingTop = isFocusInsideHeader ? '' : `${headerHeight}px`;
    };

    updateScrollPadding(document.activeElement);
    if (!headerSelector) {
      return;
    }

    const onFocusIn = (event: FocusEvent) => updateScrollPadding(event.target as Node | null);
    const onFocusOut = (event: FocusEvent) => updateScrollPadding(event.relatedTarget as Node | null);

    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, [headerHeight, headerSelector]);
}
