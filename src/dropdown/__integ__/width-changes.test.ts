// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { BasePageObject } from '@cloudscape-design/browser-test-tools/page-objects';
import useBrowser from '@cloudscape-design/browser-test-tools/use-browser';

// Opens the dropdown, then changes one of its width constraints. Returns the errors fired on the window, which
// include resize observer loop errors, and the resulting width of the dropdown content.
function openAndConstrain(browser: WebdriverIO.Browser, constraintButton: 'set-min-width' | 'set-max-width') {
  return browser.execute(async (constraintButton: string) => {
    const errors: string[] = [];
    const onError = (event: ErrorEvent) => errors.push(event.message);
    window.addEventListener('error', onError);
    // Allow the resize delivery and the width check that follows it to finish.
    const nextFrames = async () => {
      for (let i = 0; i < 4; i++) {
        await new Promise(resolve => requestAnimationFrame(resolve));
      }
    };
    document.querySelector<HTMLElement>('[data-testid="trigger"]')!.click();
    await nextFrames();
    document.querySelector<HTMLElement>(`[data-testid="${constraintButton}"]`)!.click();
    await nextFrames();
    window.removeEventListener('error', onError);
    return { errors, contentWidth: document.querySelector('[data-testid="content"]')!.getBoundingClientRect().width };
  }, constraintButton);
}

function setupTest(
  { width, query }: { width: number; query: string },
  testFn: (browser: WebdriverIO.Browser) => Promise<void>
) {
  return useBrowser({ width, height: 800 }, async browser => {
    await browser.url(`#/dropdown/width-changes?${query}`);
    await new BasePageObject(browser).waitForVisible('[data-testid="trigger"]');
    await testFn(browser);
  });
}

describe.each([false, true])('expandToViewport=%s', expandToViewport => {
  test(
    'does not cause a resize observer loop error when the minimum width outgrows the available space',
    // The trigger is offset so that 550px fits on neither side of it.
    setupTest({ width: 680, query: `expandToViewport=${expandToViewport}&triggerOffset=250` }, async browser => {
      const { errors } = await openAndConstrain(browser, 'set-min-width');
      expect(errors).toEqual([]);
    })
  );

  test(
    'applies a new maximum width to an open dropdown with content wider than the viewport',
    setupTest({ width: 1200, query: `expandToViewport=${expandToViewport}&longContent=true` }, async browser => {
      const { contentWidth } = await openAndConstrain(browser, 'set-max-width');
      expect(contentWidth).toBeLessThanOrEqual(250);
    })
  );
});
