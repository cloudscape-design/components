// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import { BasePageObject } from '@cloudscape-design/browser-test-tools/page-objects';
import useBrowser from '@cloudscape-design/browser-test-tools/use-browser';

import createWrapper from '../../../lib/components/test-utils/selectors';

const wrapper = createWrapper().findPropertyFilter();
const token = wrapper.findTokens().get(1);
const editor = token.findEditorDropdown()!;
const multiselect = editor.findValueField().findControl().findMultiselect();
const outsideArea = createWrapper().findHeader().toSelector();

test(
  'outside click with open value multiselect closes only the multiselect and keeps the unapplied selection',
  useBrowser(async browser => {
    const page = new BasePageObject(browser);
    await browser.url('#/property-filter/property-filter-tags');

    // Create an enum token "Log group = Log-group-01".
    await page.click(wrapper.findNativeInput().toSelector());
    await page.keys('Log group = Log-group-01');
    await page.keys('Enter');
    await page.waitForVisible(token.findLabel().toSelector());

    // Open the token editor and select another value without applying it.
    await page.click(token.findLabel().toSelector());
    await page.click(multiselect.findTrigger().toSelector());
    await page.click(multiselect.findDropdown().findOptionByValue('Log-group-02').toSelector());
    await expect(page.isDisplayed(multiselect.findDropdown().findOpenDropdown().toSelector())).resolves.toBe(true);

    // The first outside click only closes the multiselect dropdown.
    await page.click(outsideArea);
    await expect(page.isExisting(multiselect.findDropdown().findOpenDropdown().toSelector())).resolves.toBe(false);
    await expect(page.isDisplayed(editor.toSelector())).resolves.toBe(true);

    // The selection is preserved and can be applied.
    await page.click(editor.findSubmitButton().toSelector());
    await expect(page.getText(token.findLabel().toSelector())).resolves.toContain('Log-group-02');
  })
);
