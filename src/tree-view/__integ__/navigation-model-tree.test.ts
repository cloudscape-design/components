// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { BasePageObject } from '@cloudscape-design/browser-test-tools/page-objects';
import useBrowser from '@cloudscape-design/browser-test-tools/use-browser';

import createWrapper from '../../../lib/components/test-utils/selectors';

const wrapper = createWrapper().findTreeView();
const focusBefore = '[data-testid="focus-before"]';
const focusAfter = '[data-testid="focus-after"]';

const setupTest = (testFn: (page: BasePageObject) => Promise<void>) =>
  useBrowser(async browser => {
    await browser.url('#/tree-view/navigation-model-tree');
    const page = new BasePageObject(browser);
    await page.waitForVisible(wrapper.toSelector());
    await testFn(page);
  });

describe('navigationModel="tree"', () => {
  test(
    'Tab enters the tree view at the active tree item, and Tab and Shift+Tab leave it',
    setupTest(async page => {
      const firstItem = wrapper.findItemById('condition-1')!.toSelector();
      const groupItem = wrapper.findItemById('group-1')!.toSelector();

      await page.click(focusBefore);
      await page.keys('Tab');
      await expect(page.isFocused(firstItem)).resolves.toBe(true);

      await page.keys('ArrowDown');
      await expect(page.isFocused(groupItem)).resolves.toBe(true);

      await page.keys('Tab');
      await expect(page.isFocused(focusAfter)).resolves.toBe(true);

      await page.keys(['Shift', 'Tab']);
      await expect(page.isFocused(groupItem)).resolves.toBe(true);

      await page.keys(['Shift', 'Tab', 'Shift']);
      await expect(page.isFocused(focusBefore)).resolves.toBe(true);
    })
  );

  test(
    'Escape closes the dropdown of a control first, then returns focus to the tree item',
    setupTest(async page => {
      const item = wrapper.findItemById('condition-1')!;
      const trigger = createWrapper(item.toSelector()).findSelect().findTrigger().toSelector();

      await page.click(focusBefore);
      await page.keys(['Tab', 'Enter']);
      await expect(page.isFocused(trigger)).resolves.toBe(true);

      await page.keys('Enter');
      await expect(page.getElementAttribute(trigger, 'aria-expanded')).resolves.toBe('true');

      await page.keys('Escape');
      await expect(page.getElementAttribute(trigger, 'aria-expanded')).resolves.toBe('false');
      await expect(page.isFocused(trigger)).resolves.toBe(true);

      await page.keys('Escape');
      await expect(page.isFocused(item.toSelector())).resolves.toBe(true);
    })
  );
});
