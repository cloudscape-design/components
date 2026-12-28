// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { TestDefinition, TestSuite } from '../types';

const suite: TestSuite = {
  description: 'Tabs',
  componentName: 'tabs',
  tests: [
    {
      description: 'Permutations',
      path: 'tabs/permutations',
      screenshotType: 'permutations',
    },
    {
      description: 'Responsive permutations',
      path: 'tabs/responsive-permutations',
      screenshotType: 'screenshotArea',
      setup: async ({ page }) => {
        // Wait for effect to set scroll offset.
        await page.waitForJsTimers(500);
      },
    },
    {
      description: 'header actions stay next to overflowing tabs and wrap only in narrow containers',
      path: 'tabs/header-actions-overflow',
      screenshotType: 'screenshotArea',
      configuration: { width: 1200, height: 1400 },
      setup: async ({ page }) => {
        // Wait for the effect that measures overflow and renders the pagination buttons.
        await page.waitForJsTimers(500);
      },
    },
    {
      description: 'focuses next tab header after clicking on tab header without an href',
      path: 'tabs/integration-test',
      screenshotType: 'screenshotArea',
      setup: async ({ page }) => {
        await page.click('#first-tabs li:nth-child(3) button');
        await page.keys('ArrowRight');
      },
    },
    ...[400, 800].map<TestDefinition>(width => ({
      description: `layout at ${width}px`,
      path: 'tabs/integration-test',
      screenshotType: 'screenshotArea',
      configuration: { width, height: 600 },
    })),
    {
      description: 'focus active tab - default variant',
      path: 'tabs/integration-test',
      screenshotType: 'screenshotArea',
      setup: async ({ page }) => {
        await page.click('#click-this');
        await page.focusNextElement();
      },
    },
    {
      description: 'focus active tab - container variant',
      path: 'tabs/integration-test',
      screenshotType: 'screenshotArea',
      setup: async ({ page }) => {
        await page.click('#click-this-2');
        await page.focusNextElement();
      },
    },
    {
      description: 'focus content - default variant',
      path: 'tabs/integration-test',
      screenshotType: 'screenshotArea',
      setup: async ({ page }) => {
        await page.click('#click-this');
        await page.focusNextElement();
        await page.focusNextElement();
      },
    },
    {
      description: 'focus content - container variant',
      path: 'tabs/integration-test',
      screenshotType: 'screenshotArea',
      setup: async ({ page }) => {
        await page.click('#click-this-2');
        await page.focusNextElement();
        await page.focusNextElement();
      },
    },
    {
      description: 'Style Permutations',
      path: 'tabs/style-permutations',
      screenshotType: 'permutations',
    },
    {
      description: 'Style API v2',
      path: 'tabs/style-api-v2',
      screenshotType: 'screenshotArea',
    },
  ],
};

export default suite;
