// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { BasePageObject } from '@cloudscape-design/browser-test-tools/page-objects';
import useBrowser from '@cloudscape-design/browser-test-tools/use-browser';

import createWrapper from '../../../lib/components/test-utils/selectors';

// These tests run on every React version of the integration matrix (16, 18, 19) and have no version-specific skips.
// Page: pages/list/sortable-escape.page.tsx. The container is a component that closes on Escape by itself.

const list = createWrapper().findList();
const dragHandle = (position: number) => list.findItemByIndex(position).findDragHandle().toSelector();
const closeCount = '[data-testid="close-count"]';
const documentEscapeCount = '[data-testid="document-escape-count"]';
const containerContent = '[data-testid="container-content"]';
const itemTexts = ['One', 'Two', 'Three', 'Four'];

type Container = 'modal' | 'drawer' | 'popover' | 'dropdown';
// How the page shows that a container closed: the popover removes its content, the others call their close handler.
const closesWithHandler: Container[] = ['modal', 'drawer', 'dropdown'];

class SortableEscapePage extends BasePageObject {
  async open(container: string) {
    await this.browser.url(`#/list/sortable-escape?container=${container}`);
    await this.waitForVisible('h1');
    if (container !== 'none') {
      await this.click('[data-testid="open"]');
      await this.waitForExist(containerContent, true);
    }
    await this.focusDragHandle(1);
  }

  // Tabs to the handle, so that the focus comes from the keyboard as it does for keyboard users.
  async focusDragHandle(position: number) {
    for (let attempt = 0; attempt < 20; attempt++) {
      if (await this.isFocused(dragHandle(position))) {
        return;
      }
      await this.keys('Tab');
    }
    throw new Error(`Could not focus drag handle ${position}`);
  }

  async expectAnnouncement(announcement: string) {
    const liveRegion = await this.browser.$('[aria-live="assertive"]');
    // Using getHTML because getText returns an empty string if the live region is outside the viewport.
    await this.waitForAssertion(() => expect(liveRegion.getHTML()).resolves.toContain(announcement));
  }

  async pickUpAndMove() {
    await this.keys('Space');
    await this.expectAnnouncement('Picked up item at position 1 of 4');
    await this.keys('ArrowDown');
    await this.expectAnnouncement('Moving item to position 2 of 4');
  }

  // Clicks through script so that the focus stays where it is.
  async clickWithoutFocus(testId: string) {
    await this.browser.execute(id => (document.querySelector(`[data-testid="${id}"]`) as HTMLElement).click(), testId);
  }

  async getCount(selector: string) {
    return Number(await this.getText(selector));
  }

  async expectOpen(container: Container) {
    await expect(this.isExisting(containerContent)).resolves.toBe(true);
    if (closesWithHandler.includes(container)) {
      await expect(this.getCount(closeCount)).resolves.toBe(0);
    }
  }

  async expectClosed(container: Container) {
    if (closesWithHandler.includes(container)) {
      await this.waitForAssertion(() => expect(this.getCount(closeCount)).resolves.toBe(1));
    } else {
      await this.waitForExist(containerContent, false);
    }
  }

  async expectItemOrder(texts: string[]) {
    const actual = await this.getElementsText(list.findItems().toSelector());
    expect(actual.map(text => text.trim())).toEqual(texts);
  }

  // An Escape that is not swallowed reaches a listener on the document, which is where an app's own shortcut would be.
  async pressEscapeExpectingDocumentListener() {
    const before = await this.getCount(documentEscapeCount);
    await this.keys('Escape');
    await this.waitForAssertion(() => expect(this.getCount(documentEscapeCount)).resolves.toBe(before + 1));
  }
}

function setupTest(container: string, testFn: (page: SortableEscapePage) => Promise<void>) {
  return useBrowser(async browser => {
    const page = new SortableEscapePage(browser);
    await page.open(container);
    await testFn(page);
  });
}

describe.each<Container>(['modal', 'drawer', 'popover', 'dropdown'])('Sortable list in a %s', container => {
  test(
    'Escape closes the container when no drag is active',
    setupTest(container, async page => {
      await page.keys('Escape');
      await page.expectClosed(container);
    })
  );

  test(
    'Escape after the drag was dropped closes the container with one key press',
    setupTest(container, async page => {
      await page.pickUpAndMove();
      await page.keys('Space');
      await page.expectAnnouncement('Item moved from position 1 to position 2 of 4');
      await page.expectOpen(container);

      await page.keys('Escape');
      await page.expectClosed(container);
    })
  );
});

describe.each<Container>(['modal', 'drawer', 'popover'])('Sortable list in a %s that closes with Escape', container => {
  test(
    'the first Escape cancels the keyboard drag, the second Escape closes the container',
    setupTest(container, async page => {
      await page.pickUpAndMove();

      await page.keys('Escape');
      await page.expectAnnouncement('Reordering canceled');
      await page.expectItemOrder(itemTexts);
      await page.expectOpen(container);
      // The list keeps the focus, so that the keyboard user can continue.
      await expect(page.isFocused(dragHandle(1))).resolves.toBe(true);

      await page.keys('Escape');
      await page.expectClosed(container);
    })
  );

  test(
    'Escape is not swallowed after the list was unmounted during the drag',
    setupTest(container, async page => {
      await page.pickUpAndMove();
      await page.clickWithoutFocus('unmount-list');
      await expect(page.isExisting(list.toSelector())).resolves.toBe(false);

      await page.pressEscapeExpectingDocumentListener();
      await page.pressEscapeExpectingDocumentListener();
    })
  );

  test(
    'Escape is not swallowed after the dragged item was removed, and a new drag can be started and cancelled',
    setupTest(container, async page => {
      await page.pickUpAndMove();
      await page.clickWithoutFocus('remove-first-item');
      await expect(page.getElementsText(list.findItems().toSelector())).resolves.toHaveLength(3);

      await page.focusDragHandle(1);
      await page.keys('Space');
      await page.expectAnnouncement('Picked up item at position 1 of 3');
      // The sensor attaches its key listeners in a timeout after the drag started. An arrow key that is announced
      // proves they are attached, so that the Escape below does not race with them.
      await page.keys('ArrowDown');
      await page.expectAnnouncement('Moving item to position 2 of 3');
      await page.keys('Escape');
      await page.expectAnnouncement('Reordering canceled');
      await page.expectOpen(container);
    })
  );
});

describe('Sortable list in a dropdown', () => {
  test(
    'the first Escape closes the dropdown during a drag, as its own handler runs first',
    setupTest('dropdown', async page => {
      await page.pickUpAndMove();

      await page.keys('Escape');
      await page.expectClosed('dropdown');
    })
  );
});

describe('Sortable list in a drawer without a backdrop', () => {
  test(
    'Escape cancels the keyboard drag and keeps the drawer open, which does not handle Escape without a backdrop',
    setupTest('drawer-no-backdrop', async page => {
      await page.pickUpAndMove();

      await page.keys('Escape');
      await page.expectAnnouncement('Reordering canceled');
      await page.expectItemOrder(itemTexts);

      await page.keys('Escape');
      await page.expectOpen('drawer');
    })
  );
});

describe('Sortable list outside of a container', () => {
  test(
    'Escape cancels the keyboard drag, and the list can be dragged again',
    setupTest('none', async page => {
      await page.pickUpAndMove();
      await page.keys('Escape');
      await page.expectAnnouncement('Reordering canceled');
      await page.expectItemOrder(itemTexts);

      await page.keys('Space');
      await page.expectAnnouncement('Picked up item at position 1 of 4');
    })
  );
});
