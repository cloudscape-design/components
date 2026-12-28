// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

/**
 * Gives elements the scroll behavior of a browser, which jsdom does not have:
 * - an element made scrollable has its own scroll offset, clamped to `scrollHeight - clientHeight`;
 * - when its content shrinks, the browser clamps the offset the next time it lays out, and the lost offset is gone;
 * - every other element has no scroll range, so its `scrollTop` stays 0.
 * Every write to any element's `scrollTop` is recorded as `<name>=<value>`, so a test can tell which elements were
 * scrolled. Names are strings because a failed assertion that prints a DOM element cannot be sent between jest workers.
 *
 * Call `restore()` in `afterEach`.
 */
export function createScrollModel() {
  const writes: string[] = [];
  const names = new WeakMap<Element, string>();
  const record = (element: Element, value: number) => {
    writes.push(`${names.get(element) ?? `${element.tagName.toLowerCase()}.${element.className}`}=${value}`);
  };
  const clampers: Array<() => void> = [];

  // Elements without a scroll range: remember the write and leave the offset at 0.
  const original = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop')!;
  Object.defineProperty(Element.prototype, 'scrollTop', {
    configurable: true,
    get: () => 0,
    set(this: Element, value: number) {
      record(this, value);
    },
  });

  return {
    /** The writes to `scrollTop` since the last `clearWrites()`, for example `['list=1500']`. */
    writes: () => [...writes],
    clearWrites: () => writes.splice(0),
    /** Gives the element its own scroll offset. `scrollHeight` is read whenever the offset is read or clamped. */
    makeScrollable(element: Element, name: string, size: { clientHeight: number; scrollHeight: () => number }) {
      names.set(element, name);
      let offset = 0;
      const maxOffset = () => Math.max(0, size.scrollHeight() - size.clientHeight);
      const clamp = () => (offset = Math.min(offset, maxOffset()));
      clampers.push(clamp);
      Object.defineProperty(element, 'scrollTop', {
        configurable: true,
        get() {
          clamp();
          return offset;
        },
        set(value: number) {
          record(element, value);
          offset = Math.min(Math.max(0, value), maxOffset());
        },
      });
      Object.defineProperty(element, 'scrollHeight', { configurable: true, get: size.scrollHeight });
      Object.defineProperty(element, 'clientHeight', { configurable: true, get: () => size.clientHeight });
    },
    /** What a browser does when it measures: clamps every scroll offset to the current range of its element. */
    layout() {
      clampers.forEach(clamp => clamp());
    },
    restore() {
      Object.defineProperty(Element.prototype, 'scrollTop', original);
    },
  };
}
