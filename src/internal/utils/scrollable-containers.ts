// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import { findUpUntil } from '@cloudscape-design/component-toolkit/dom';

import { isHTMLElement } from './dom';

export interface BoundingBox {
  blockSize: number;
  inlineSize: number;
  insetBlockStart: number;
  insetInlineStart: number;
}

export const getOverflowParents = (element: HTMLElement): HTMLElement[] => {
  const parents = [];
  let node: HTMLElement | null = element;

  while ((node = node.parentElement) && node !== element.ownerDocument.body) {
    if (getComputedStyle(node).overflow !== 'visible') {
      parents.push(node);
    }
  }
  return parents;
};

export function getViewportDimensions(element: HTMLElement): BoundingBox {
  const owningWindow = element.ownerDocument.defaultView ?? window;
  return {
    blockSize: owningWindow.visualViewport?.height ?? owningWindow.innerHeight,
    inlineSize: owningWindow.visualViewport?.width ?? owningWindow.innerWidth,
    insetBlockStart: 0,
    insetInlineStart: 0,
  };
}

export const getOverflowParentDimensions = ({
  element,
  excludeClosestParent = false,
  expandToViewport = false,
  canExpandOutsideViewport = false,
}: {
  element: HTMLElement;
  excludeClosestParent: boolean;
  expandToViewport: boolean;
  canExpandOutsideViewport: boolean;
}): BoundingBox[] => {
  const parents = expandToViewport
    ? []
    : getOverflowParents(element).map(el => {
        const { height, width, top, left } = el.getBoundingClientRect();
        return {
          // Treat the whole scrollable area as the available height
          // if we're allowed to expand past the viewport.
          blockSize: canExpandOutsideViewport ? el.scrollHeight : height,
          inlineSize: width,
          insetBlockStart: top,
          insetInlineStart: left,
        };
      });

  if (excludeClosestParent && !expandToViewport) {
    parents.shift();
  }

  if (canExpandOutsideViewport && !expandToViewport) {
    const document = element.ownerDocument;
    const documentDimensions = document.documentElement.getBoundingClientRect();
    parents.push({
      inlineSize: Math.max(documentDimensions.width, document.documentElement.clientWidth),
      blockSize: Math.max(documentDimensions.height, document.documentElement.clientHeight),
      insetBlockStart: documentDimensions.top,
      insetInlineStart: documentDimensions.left,
    });
  } else {
    parents.push(getViewportDimensions(element));
  }

  return parents;
};

type ScrollIntoViewOptions = Parameters<HTMLElement['scrollIntoView']>[0];

/**
 * Calls `scrollIntoView` on the provided element with sensible defaults. If
 * the element does not exist or does not support the `scrollIntoView`
 * method, it will do nothing. This wrapper is created to support environments
 * where the native function is not available like JSDom (feature request:
 * https://github.com/jsdom/jsdom/issues/1422).
 *
 * @param element to be scrolled into view
 * @param options native options for `scrollIntoView`
 */
export function scrollElementIntoView(
  element: HTMLElement | undefined,
  options: ScrollIntoViewOptions = { block: 'nearest', inline: 'nearest' }
) {
  element?.scrollIntoView?.(options);
}

export function calculateScroll({ insetBlockStart, blockSize }: BoundingBox) {
  if (insetBlockStart < 0) {
    return insetBlockStart;
  } else if (insetBlockStart + blockSize > window.innerHeight) {
    if (blockSize > window.innerHeight) {
      return insetBlockStart;
    } else {
      return insetBlockStart + blockSize - window.innerHeight;
    }
  }
  return 0;
}

/**
 * For elements with fixed position, the browser's native scrollIntoView API doesn't work,
 * so we need to manually scroll to the element's position.
 * Supports only vertical scrolling.
 */
export function scrollRectangleIntoView(box: BoundingBox, scrollableParent?: HTMLElement) {
  const scrollAmount = calculateScroll(box);
  if (scrollAmount) {
    (scrollableParent || window).scrollBy(0, scrollAmount);
  }
}

/**
 * Returns the element's ancestors whose computed `overflow-y` is `auto` or `scroll`,
 * ordered nearest-first. These are the ancestors capable of producing a vertical scrollbar.
 */
export function getScrollableParents(element: HTMLElement): HTMLElement[] {
  const parents: HTMLElement[] = [];
  let node = element.parentElement;
  while (node) {
    if (isHTMLElement(node) && ['auto', 'scroll'].includes(getComputedStyle(node).overflowY)) {
      parents.push(node);
    }
    node = node.parentElement;
  }
  return parents;
}

// https://drafts.csswg.org/css-overflow-3/#overflow-propagation: when the root element's overflow is visible in
// both axes, the body's overflow applies to the viewport (in standards and quirks mode alike), so the body itself
// does not scroll and the viewport is the actual scroll container.
function isViewportPropagatedBody(node: HTMLElement) {
  const root = node.ownerDocument.documentElement;
  if (node !== node.ownerDocument.body || node.parentElement !== root) {
    return false;
  }
  const rootStyle = getComputedStyle(root);
  // Containment on the root or body disables the propagation, so the body scrolls independently.
  const contained = [rootStyle, getComputedStyle(node)].some(style => !!style.contain && style.contain !== 'none');
  return !contained && rootStyle.overflowX === 'visible' && rootStyle.overflowY === 'visible';
}

function getDocumentScroller(document: Document): HTMLElement {
  const { scrollingElement, compatMode, body, documentElement } = document;
  if (isHTMLElement(scrollingElement)) {
    return scrollingElement;
  }
  return compatMode === 'BackCompat' ? body : documentElement;
}

interface FirstScrollableParentOptions {
  /**
   * When `false`, returns the nearest ancestor (excluding the element itself) whose computed `overflow-y` is
   * `auto`, `scroll` or `overlay`, even if its content does not currently overflow. A `body` whose overflow is
   * propagated to the viewport is normalized to the document's scrolling element. Defaults to `true`.
   */
  requireOverflow?: boolean;
}

/**
 * Returns the first scrollable element, starting from the element itself, whose `overflow-y` is `auto` or
 * `scroll` and whose content currently overflows. See `requireOverflow` for finding the scroll container an
 * element lives in regardless of overflow. Returns `undefined` when none is found.
 */
export function getFirstScrollableParent(
  element: HTMLElement,
  { requireOverflow = true }: FirstScrollableParentOptions = {}
): HTMLElement | undefined {
  if (!requireOverflow) {
    return getNearestScrollContainer(element);
  }
  return (
    findUpUntil(element, el => {
      const overflows = el.scrollHeight > el.clientHeight;
      return overflows && ['scroll', 'auto'].includes(getComputedStyle(el).overflowY);
    }) || undefined
  );
}

function getNearestScrollContainer(element: HTMLElement): HTMLElement | undefined {
  let node = element.parentElement;
  while (node) {
    if (isHTMLElement(node) && ['auto', 'scroll', 'overlay'].includes(getComputedStyle(node).overflowY)) {
      return isViewportPropagatedBody(node) ? getDocumentScroller(node.ownerDocument) : node;
    }
    node = node.parentElement;
  }
  return undefined;
}
