// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { TestSuite } from '../types';

const suite: TestSuite = {
  description: 'Tooltip',
  componentName: 'tooltip',
  tests: [
    {
      description: 'Style API v2 - tooltip visible',
      path: 'tooltip/style-api-v2',
      screenshotType: 'screenshotArea',
      setup: async ({ page }) => {
        await page.hoverElement('[aria-label="Copy"]');
      },
    },
    {
      description: 'Tooltip in dark and compact mode applied to an element other than the body',
      path: 'tooltip/simple',
      screenshotType: 'viewport',
      configuration: { width: 1200, height: 1000 },
      setup: async ({ page }) => {
        await page.hoverElement('[data-testid="scoped-mode-button"]');
      },
    },
  ],
};

export default suite;
