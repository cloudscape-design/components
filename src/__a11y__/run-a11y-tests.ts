// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import useBrowser from '@cloudscape-design/browser-test-tools/use-browser';

import { findAllPages, isReact18OrNewer } from '../__integ__/utils';
import A11yPageObject from './a11y-page-object';

type Theme = 'visual-refresh' | 'one-theme';
type Mode = 'light' | 'dark';

function setupTest(url: string, testFn: (page: A11yPageObject) => Promise<void>) {
  return useBrowser(async browser => {
    const page = new A11yPageObject(browser);
    await browser.url(url);
    await page.waitForPageContent();
    await testFn(page);
  });
}

function urlFormatter(inputUrl: string, theme: Theme, mode: Mode) {
  const params = new URLSearchParams({ mode });
  if (theme === 'one-theme') {
    params.set('theme', theme);
  }
  return `#/${inputUrl}?${params}`;
}

/**
 * Pages skipped on React 18 and newer because of known issues in components that render differently there.
 * Prompt input token mode (React 18+) sets aria-expanded on its role="textbox" element, which is not allowed.
 */
const react18OrNewerSkipPages = [
  'prompt-input/menu-style',
  'prompt-input/permutations',
  'prompt-input/shortcuts',
  'prompt-input/style-api-v2',
];

export default function runA11yTests(theme: Theme, mode: Mode, skip: string[] = []) {
  describe(`A11y checks for ${mode} ${theme}`, () => {
    findAllPages().forEach(inputUrl => {
      const skipPages = [
        ...skip,
        ...(isReact18OrNewer ? react18OrNewerSkipPages : []),
        'theming/tokens',
        'theming/themed-components',
        // this page intentionally has issues to test the helper
        'undefined-texts',
        'app-layout/with-error-boundaries',
        // nested app layouts aren't accessible, as every page should contain a level-one heading
        'app-layout-toolbar/without-toolbar-nested',
        // Test pages that intentionally render multiple App Layout instances.
        'app-layout/global-nav-breadcrumbs-multi-layout',
        'app-layout/global-nav-breadcrumbs-hidden-instances-iframe',
      ];
      const testFunction = skipPages.includes(inputUrl) ? test.skip : test;
      const url = urlFormatter(inputUrl, theme, mode);
      testFunction(
        url,
        setupTest(url, page => page.assertNoAxeViolations())
      );
    });
  });
}
