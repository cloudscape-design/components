// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { BasePageObject } from '@cloudscape-design/browser-test-tools/page-objects';
import useBrowser from '@cloudscape-design/browser-test-tools/use-browser';

import createWrapper from '../../../lib/components/test-utils/selectors';

const carousel = createWrapper().findCarousel();

class CarouselPage extends BasePageObject {
  async focusBefore() {
    await this.click('#focus-before');
  }

  activeItemIds() {
    return this.browser.execute(
      selector => Array.from(document.querySelectorAll(selector)).map(element => element.getAttribute('data-testid')),
      carousel.findActiveItems().toSelector()
    );
  }
}

const setupTest = (testFn: (page: CarouselPage) => Promise<void>) => {
  return useBrowser(async browser => {
    const page = new CarouselPage(browser);
    await browser.url('#/carousel/integ');
    await page.waitForVisible(carousel.toSelector());
    await testFn(page);
  });
};

test(
  'Tab follows the reading order: items, play/pause, previous, page indicators, next',
  setupTest(async page => {
    await page.focusBefore();
    const order = [
      carousel.find('[role="tabpanel"]').toSelector(),
      carousel.findItemById('item-1').findLink().toSelector(),
      carousel.findPlayPauseButton().toSelector(),
      carousel.findPreviousButton().toSelector(),
      carousel.findActivePageIndicator().toSelector(),
      carousel.findNextButton().toSelector(),
    ];
    for (const selector of order) {
      await page.keys(['Tab']);
      await expect(page.isFocused(selector)).resolves.toBe(true);
    }
  })
);

test(
  'arrow keys, Home and End on the page indicators change the page and move focus',
  setupTest(async page => {
    await page.focusBefore();
    await page.keys(['Tab', 'Tab', 'Tab', 'Tab', 'Tab']);
    await expect(page.isFocused(carousel.findPageIndicatorByIndex(1).toSelector())).resolves.toBe(true);

    await page.keys(['ArrowRight']);
    await expect(page.isFocused(carousel.findPageIndicatorByIndex(2).toSelector())).resolves.toBe(true);
    await expect(page.activeItemIds()).resolves.toEqual(['item-2']);

    await page.keys(['End']);
    await expect(page.isFocused(carousel.findPageIndicatorByIndex(3).toSelector())).resolves.toBe(true);
    await expect(page.activeItemIds()).resolves.toEqual(['item-3']);

    await page.keys(['Home']);
    await expect(page.isFocused(carousel.findPageIndicatorByIndex(1).toSelector())).resolves.toBe(true);
    await expect(page.activeItemIds()).resolves.toEqual(['item-1']);
  })
);

test(
  'rotation stops when keyboard focus moves into the carousel',
  setupTest(async page => {
    await page.focusBefore();
    await page.keys(['Tab']);
    await page.waitForAssertion(() =>
      expect(page.getElementAttribute(carousel.findPlayPauseButton().toSelector(), 'aria-label')).resolves.toBe(
        'Start automatic rotation'
      )
    );
    await expect(page.activeItemIds()).resolves.toEqual(['item-1']);
  })
);
