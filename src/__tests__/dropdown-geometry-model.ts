// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import dropdownStyles from '../../lib/components/dropdown/styles.selectors.js';
import dropdownTestClasses from '../../lib/components/dropdown/test-classes/styles.selectors.js';

export interface ContentSize {
  width: number;
  height: number;
}

const ROW_HEIGHT = 31;

/**
 * A model of the size of a dropdown that lists options, from what is rendered in it right now: as wide as its widest
 * option, group label or footer text, scaled to 260px + 3px per character so that texts which differ by a few
 * characters make different widths, and as high as its rows and its footer, which are 31px each.
 */
export function measureOptionsList(dropdown: HTMLElement): ContentSize {
  const rows = Array.from(dropdown.querySelectorAll('[role=option], [role=presentation]'));
  const footer = dropdown.querySelector(`.${dropdownTestClasses.footer}`)?.textContent ?? '';
  const texts = [...rows.map(row => row.textContent!), footer];
  return {
    width: 260 + 3 * Math.max(...texts.map(text => text.length)),
    height: (rows.length + (footer ? 1 : 0)) * ROW_HEIGHT,
  };
}

/**
 * Gives the dropdown a geometry, which jsdom does not have, so the real `calculatePosition` can run and a test can
 * assert the layout it applies:
 * - the trigger has a fixed box;
 * - every other element, which includes the overflow parents of the dropdown, covers the viewport;
 * - the size of the open dropdown is whatever `measureContent` returns for what is rendered in it right now.
 *
 * With the viewport of jsdom (1024 x 768), a trigger with a bottom edge at `bottom` leaves `768 - bottom - 50` px below
 * it for the dropdown, and `bottom - triggerHeight - 50` px above it.
 *
 * Call `restore()` in `afterEach`.
 */
export function createDropdownGeometry({
  trigger,
  measureContent,
}: {
  trigger: { left: number; top: number; width: number; height: number };
  measureContent: (dropdown: HTMLElement) => ContentSize;
}) {
  const box = (left: number, top: number, width: number, height: number) => ({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  });
  const isDropdown = (element: Element) => !!element.classList?.contains(dropdownStyles.dropdown);
  const isTrigger = (element: Element) => element.classList.contains(dropdownTestClasses.trigger);

  const rectSpy = jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (isTrigger(this)) {
      return box(trigger.left, trigger.top, trigger.width, trigger.height);
    }
    if (isDropdown(this)) {
      const { width, height } = measureContent(this as HTMLElement);
      return box(0, 0, width, height);
    }
    return box(0, 0, window.innerWidth, window.innerHeight);
  });
  const heightSpy = jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
    this: HTMLElement
  ) {
    return isTrigger(this) ? trigger.height : isDropdown(this) ? measureContent(this).height : 0;
  });

  return {
    /**
     * What a dropdown shows after its last layout: the side of its trigger it is on, its width and the height of its
     * scroll area. `root` is the dropdown element, or an element which contains the dropdown. Of the offset from the
     * trigger, the inset on the side of the trigger that the dropdown is on is returned.
     */
    appliedLayout(root: ParentNode = document) {
      const dropdown = isDropdown(root as Element)
        ? (root as HTMLElement)
        : root.querySelector<HTMLElement>(`.${dropdownStyles.dropdown}`)!;
      const content = dropdown.querySelector<HTMLElement>(`.${dropdownStyles['dropdown-content']}`)!;
      const above =
        dropdown.classList.contains(dropdownStyles['dropdown-drop-up']) || dropdown.style.insetBlockEnd !== '';
      return {
        side: above ? 'above' : 'below',
        inlineSize: dropdown.style.inlineSize,
        maxBlockSize: content.style.maxBlockSize,
        offset: above ? dropdown.style.insetBlockEnd : dropdown.style.insetBlockStart,
      };
    },
    restore() {
      rectSpy.mockRestore();
      heightSpy.mockRestore();
    },
  };
}
