// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { TestDefinition, TestSuite } from '../types';

const suite: TestSuite = {
  description: 'Property filter',
  componentName: 'property-filter',
  tests: [
    {
      description: 'token editor popover',
      path: 'property-filter/token-editor',
      screenshotType: 'screenshotArea',
      setup: async ({ page }) => {
        await page.click('.property-filter-default [aria-haspopup=dialog]');
      },
    },
    {
      description: 'filtering token select',
      path: 'property-filter/token-editor',
      screenshotType: 'screenshotArea',
      setup: async ({ page }) => {
        await page.click('.property-filter-default [aria-haspopup=listbox]');
      },
    },
    {
      description: 'token editor popover overflow',
      path: 'property-filter/token-editor',
      screenshotType: 'screenshotArea',
      setup: async ({ page }) => {
        await page.click('.property-filter-overflow [aria-haspopup=dialog]');
      },
    },
    {
      description: 'token editor custom property boolean',
      path: 'property-filter/token-editor',
      screenshotType: 'screenshotArea',
      setup: async ({ page }) => {
        await page.click('.property-filter-custom-prop-boolean [aria-haspopup=dialog]');
      },
    },
    {
      description: 'token editor custom property datetime',
      path: 'property-filter/token-editor',
      screenshotType: 'screenshotArea',
      setup: async ({ page }) => {
        await page.click('.property-filter-custom-prop-datetime [aria-haspopup=dialog]');
      },
    },
    {
      description: 'token editor group string property',
      path: 'property-filter/token-editor',
      screenshotType: 'screenshotArea',
      setup: async ({ page, wrapper }) => {
        const propertyFilter = wrapper.findPropertyFilter('.property-filter-group-editor');
        await page.click(propertyFilter.findTokens().get(1).findLabel().toSelector());
      },
    },
    {
      description: 'token editor group datetime property',
      path: 'property-filter/token-editor',
      screenshotType: 'screenshotArea',
      setup: async ({ page, wrapper }) => {
        const propertyFilter = wrapper.findPropertyFilter('.property-filter-group-editor');
        // Open 1st token editor dropdown
        await page.click(propertyFilter.findTokens().get(1).findLabel().toSelector());
        // Close 1st token editor dropdown.
        await page.keys(['Escape']);
        // Open 2nd token editor dropdown.
        await page.keys(['Tab', 'Tab', 'Tab', 'Enter']);
      },
    },
    {
      description: 'token editor enum property',
      path: 'property-filter/token-editor',
      screenshotType: 'screenshotArea',
      setup: async ({ page, wrapper }) => {
        const propertyFilter = wrapper.findPropertyFilter('.property-filter-group-editor');
        await page.click(propertyFilter.findNativeInput().toSelector());
        await page.keys('state = s');
      },
    },
    {
      description: 'token editor enum property no matches',
      path: 'property-filter/token-editor',
      screenshotType: 'screenshotArea',
      setup: async ({ page, wrapper }) => {
        const propertyFilter = wrapper.findPropertyFilter('.property-filter-group-editor');
        await page.click(propertyFilter.findNativeInput().toSelector());
        await page.keys('state = x');
      },
    },
    {
      description: 'permutations',
      path: 'property-filter/permutations',
      screenshotType: 'permutations',
    },
    {
      description: 'tokens permutations',
      path: 'property-filter/property-filter-tokens-permutations',
      screenshotType: 'permutations',
    },
    ...[400, 1200].map<TestDefinition>(width => ({
      description: `editor permutations at ${width}`,
      path: 'property-filter/property-filter-editor-permutations',
      screenshotType: 'permutations',
      configuration: { width },
    })),
    {
      description: 'split panel integration',
      tests: [
        {
          description: 'main content dropdown',
          path: 'property-filter/split-panel-app-layout-integration',
          screenshotType: 'viewport',
          setup: async ({ page }) => {
            await page.click('.main-content input[aria-label="your choice"]');
          },
        },
        {
          description: 'main content popover',
          path: 'property-filter/split-panel-app-layout-integration',
          screenshotType: 'viewport',
          setup: async ({ page }) => {
            await page.click('.main-content button[aria-haspopup=dialog]');
          },
        },
      ],
    },
    {
      description: 'virtual scroll navigate through 100 items',
      path: 'property-filter/virtual-scroll',
      screenshotType: 'screenshotArea',
      setup: async ({ page, wrapper }) => {
        const propertyFilter = wrapper.findPropertyFilter();
        await page.click(propertyFilter.findNativeInput().toSelector());
        await page.keys('Property = ');
        for (let i = 0; i < 100; i++) {
          await page.keys('ArrowDown');
        }
      },
    },
    {
      description: 'virtual scroll navigate through 100 enum items',
      path: 'property-filter/virtual-scroll',
      screenshotType: 'screenshotArea',
      setup: async ({ page, wrapper }) => {
        const propertyFilter = wrapper.findPropertyFilter();
        await page.click(propertyFilter.findNativeInput().toSelector());
        await page.keys('Enum property = ');
        for (let i = 0; i < 100; i++) {
          await page.keys('ArrowDown');
        }
      },
    },
    {
      description: 'virtual scroll enum token editor',
      path: 'property-filter/virtual-scroll',
      screenshotType: 'screenshotArea',
      setup: async ({ page, wrapper }) => {
        const propertyFilter = wrapper.findPropertyFilter();
        await page.click(propertyFilter.findNativeInput().toSelector());
        await page.keys('Enum property = ');
        await page.click(propertyFilter.findDropdown().findOption(1).toSelector());
        await page.click(propertyFilter.findPropertySubmitButton().toSelector());
        await page.click(propertyFilter.findTokens().get(1).findLabel().toSelector());
        const valueMultiselect = propertyFilter
          .findTokens()
          .get(1)
          .findEditorDropdown()!
          .findValueField()
          .findControl()!
          .findMultiselect();
        await page.click(valueMultiselect.findTrigger().toSelector());
      },
    },
    ...[false, true].map<TestDefinition>(expandToViewport => ({
      description: `dropdown grown to fit long value suggestions, expandToViewport=${expandToViewport}`,
      path: 'property-filter/long-values',
      screenshotType: 'viewport',
      queryParams: { expandToViewport: `${expandToViewport}` },
      configuration: { width: 1200, height: 800 },
      setup: async ({ page, wrapper }) => {
        const propertyFilter = wrapper.findPropertyFilter();
        const dropdown = propertyFilter.findDropdown({ expandToViewport }).findOpenDropdown().toSelector();
        await page.click(propertyFilter.findNativeInput().toSelector());
        await page.waitForVisible(dropdown);
        const { width: initialWidth } = await page.getBoundingBox(dropdown);
        await page.keys('Identifier = ');
        await page.waitForAssertion(async () => {
          const { width } = await page.getBoundingBox(dropdown);
          if (width <= initialWidth) {
            throw new Error(`Expected the dropdown to grow beyond ${initialWidth}px, but it is ${width}px wide`);
          }
        });
      },
    })),
    ...[false, true].map<TestDefinition>(expandToViewport => ({
      description: `dropdown above the input stays above and grows while typing past the content key steps, expandToViewport=${expandToViewport}`,
      path: 'property-filter/long-values',
      screenshotType: 'viewport',
      // The property filter is pushed down so that the dropdown opens above it.
      queryParams: { expandToViewport: `${expandToViewport}`, offsetTop: '330' },
      configuration: { width: 1200, height: 500 },
      setup: async ({ page, wrapper }) => {
        const propertyFilter = wrapper.findPropertyFilter();
        const input = propertyFilter.findNativeInput().toSelector();
        const dropdown = propertyFilter.findDropdown({ expandToViewport }).findOpenDropdown().toSelector();
        await page.click(input);
        await page.waitForVisible(dropdown);
        const { top: inputTop } = await page.getBoundingBox(input);
        const { width: initialWidth } = await page.getBoundingBox(dropdown);
        // The dropdown lays out again when the typed text passes 16, 32, 48 and 64 characters.
        const text = 'Identifier = arn:aws:apprunner:ap-southeast-2:123456789012:autoscalingconfiguration/Default';
        let typed = 0;
        for (const length of [16, 32, 48, 64, 80]) {
          await page.keys(text.slice(typed, length));
          typed = length;
          await page.waitForAssertion(async () => {
            const { top, bottom, width } = await page.getBoundingBox(dropdown);
            if (width <= initialWidth) {
              throw new Error(`Expected the dropdown to grow beyond ${initialWidth}px, but it is ${width}px wide`);
            }
            if (bottom > inputTop) {
              throw new Error(`Expected the dropdown above the input (${inputTop}px), but it ends at ${bottom}px`);
            }
            if (top < 0) {
              throw new Error(`Expected the dropdown inside of the viewport, but it starts at ${top}px`);
            }
          });
        }
      },
    })),
  ],
};

export default suite;
