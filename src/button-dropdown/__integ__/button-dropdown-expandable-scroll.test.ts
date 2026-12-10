// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import useBrowser from '@cloudscape-design/browser-test-tools/use-browser';

import ButtonDropdownPage from '../../__integ__/page-objects/button-dropdown-page';

const GROUP_ID = 'group';
// Wrapped items make the list 2833px high at this window size, but only 1233px high when the dropdown lays out
// its content on single lines to measure it. An offset above the single-line height is lost when the offset is
// read while the content is on single lines.
const SCROLL_OFFSET = 2000;

class WrappedItemsPage extends ButtonDropdownPage {
  constructor(browser: ConstructorParameters<typeof ButtonDropdownPage>[1]) {
    super('wrapped-items', browser);
  }

  // There is no test-utils finder for the list of an expanded group.
  listSelector = '[role="menu"][aria-label="Resources"]';

  async getListScrollTop() {
    const { top } = await this.getElementScroll(this.listSelector);
    return top;
  }

  addItem() {
    // A click outside of the dropdown closes it, so the page adds the item itself.
    return this.browser.execute(() => (window as unknown as { __addItem: () => void }).__addItem());
  }
}

function setupTest(expandToViewport: boolean, testFn: (page: WrappedItemsPage) => Promise<void>) {
  return useBrowser({ width: 800, height: 500 }, async browser => {
    const page = new WrappedItemsPage(browser);
    await browser.url(`#/button-dropdown/expandable-wrapped-items?expandToViewport=${expandToViewport}`);
    await page.waitForVisible(page.getTrigger());
    await testFn(page);
  });
}

describe.each([false, true])(
  'ButtonDropdown expandable group with wrapped items (expandToViewport=%s)',
  expandToViewport => {
    test(
      'keeps the scroll offset of the group list when an item is added while the group is open',
      setupTest(expandToViewport, async page => {
        await page.clickTrigger();
        await page.toggleGroup(GROUP_ID);
        expect(await page.getItemCount('item-40')).toBe(1);

        await page.elementScrollTo(page.listSelector, { top: SCROLL_OFFSET });
        // The page must be able to scroll this far, otherwise the browser has already clamped the offset.
        expect(await page.getListScrollTop()).toBe(SCROLL_OFFSET);

        await page.addItem();
        await page.waitForAssertion(async () => expect(await page.getItemCount('item-41')).toBe(1));

        expect(await page.isDropdownOpen()).toBe(true);
        expect(await page.getListScrollTop()).toBe(SCROLL_OFFSET);
      })
    );
  }
);
