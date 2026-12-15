// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import createWrapper, { BarChartWrapper, MixedLineBarChartWrapper } from '../../../lib/components/test-utils/selectors';
import { setupTest } from './common';
import { setupPopoverPositionTest } from './popover-position-page';

import chartPlotStyles from '../../../lib/components/internal/components/chart-plot/styles.selectors.js';
import mixedChartStyles from '../../../lib/components/mixed-line-bar-chart/styles.selectors.js';

const chartWrapper = createWrapper().findMixedLineBarChart('#chart');
const groupedBarWrapper = new BarChartWrapper('#chart-grouped');
const stackedBarWrapper = new BarChartWrapper('#chart-stacked');
const horizontalBarWrapper = new BarChartWrapper('#chart-horizontal');
const computedDomainChartWrapper = new BarChartWrapper('#chart-no-domain');

const popoverHeaderSelector = (wrapper: MixedLineBarChartWrapper = chartWrapper) =>
  wrapper.findDetailPopover().findHeader().toSelector();
const popoverContentSelector = (wrapper: MixedLineBarChartWrapper = chartWrapper) =>
  wrapper.findDetailPopover().findContent().toSelector();
const popoverDismissSelector = (wrapper: MixedLineBarChartWrapper = chartWrapper) =>
  wrapper.findDetailPopover().findDismissButton().toSelector();
const highlightedSeriesSelector = (wrapper: MixedLineBarChartWrapper = chartWrapper) =>
  wrapper.findHighlightedSeries().toSelector();
const seriesSVGSelector = (wrapper: MixedLineBarChartWrapper = chartWrapper) =>
  wrapper.find(`.${chartPlotStyles.root}`).toSelector();
const dimmedElementsSelector = (wrapper: MixedLineBarChartWrapper = chartWrapper) =>
  wrapper.findAll(`.${mixedChartStyles['series--dimmed']}`).toSelector();
const filterWrapper = chartWrapper.findDefaultFilter();
const legendWrapper = chartWrapper.findLegend();

describe('Legend', () => {
  test(
    'can be controlled with mouse',
    setupTest('#/mixed-line-bar-chart/test', async page => {
      // Scroll down to get access to the legend
      await page.windowScrollTo({ top: 200 });

      // Hover over first segment in the legend
      await page.hoverElement(legendWrapper.findItems().get(1).toSelector());

      await expect(page.getText(legendWrapper.findHighlightedItem().toSelector())).resolves.toBe('Happiness');
      await expect(page.getElementAttribute(highlightedSeriesSelector(), 'aria-label')).resolves.toEqual('Happiness');
    })
  );

  test(
    'can be controlled with keyboard',
    setupTest('#/mixed-line-bar-chart/test', async page => {
      await page.click('#focus-target');

      // Tab to first legend item
      await page.keys(['Tab', 'Tab', 'Tab']);
      await expect(page.getText(legendWrapper.findHighlightedItem().toSelector())).resolves.toBe('Happiness');
      await expect(page.getElementAttribute(highlightedSeriesSelector(), 'aria-label')).resolves.toEqual('Happiness');

      // Move to third item
      await page.keys(['ArrowRight']);
      await page.keys(['ArrowRight']);
      await expect(page.getText(legendWrapper.findHighlightedItem().toSelector())).resolves.toBe('Threshold');
      await expect(page.getElementAttribute(highlightedSeriesSelector(), 'aria-label')).resolves.toEqual('Threshold');
    })
  );

  test(
    'highlighted legend elements should be not be highlighted when user hovers away',
    setupTest('#/mixed-line-bar-chart/test', async page => {
      // Scroll down to get access to the legend
      await page.windowScrollTo({ top: 200 });

      // Hover over first segment in the legend
      await page.hoverElement(legendWrapper.findItems().get(1).toSelector());

      // Verify that no legend is highlighted
      await page.hoverElement(chartWrapper.findFilterContainer().toSelector());
      await expect(page.getText(legendWrapper.findHighlightedItem().toSelector())).rejects.toThrow();
    })
  );
});

describe('Filter', () => {
  test(
    'can filter out segments',
    setupTest('#/mixed-line-bar-chart/test', async page => {
      await expect(page.getElementsCount(chartWrapper.findSeries().toSelector())).resolves.toBe(3);
      await expect(page.getElementsCount(legendWrapper.findItems().toSelector())).resolves.toBe(3);

      // Open filter
      await page.click(chartWrapper.findDefaultFilter().findTrigger().toSelector());
      await page.waitForVisible(chartWrapper.findDefaultFilter().findDropdown().findOpenDropdown().toSelector());

      // Deselect the first and third segments
      await page.click(filterWrapper.findDropdown().findOption(3).toSelector());
      await page.click(filterWrapper.findDropdown().findOption(1).toSelector());
      await page.keys(['Escape']);

      await expect(page.getElementsCount(chartWrapper.findSeries().toSelector())).resolves.toBe(1);
      await expect(page.getElementsCount(legendWrapper.findItems().toSelector())).resolves.toBe(1);
      await expect(
        page.getElementAttribute(chartWrapper.findSeries().get(1).toSelector(), 'aria-label')
      ).resolves.toEqual('Calories');
    })
  );

  test(
    'maintains series order',
    setupTest('#/mixed-line-bar-chart/test', async page => {
      // Open filter
      await page.click(chartWrapper.findDefaultFilter().findTrigger().toSelector());
      await page.waitForVisible(chartWrapper.findDefaultFilter().findDropdown().findOpenDropdown().toSelector());

      // Filter out two segments and then re-enable them in reverse order
      await page.click(filterWrapper.findDropdown().findOption(3).toSelector());
      await page.click(filterWrapper.findDropdown().findOption(1).toSelector());
      await page.click(filterWrapper.findDropdown().findOption(1).toSelector());
      await page.click(filterWrapper.findDropdown().findOption(3).toSelector());
      await page.keys(['Escape']);

      await expect(page.getElementsCount(chartWrapper.findSeries().toSelector())).resolves.toBe(3);
      await expect(page.getElementsCount(legendWrapper.findItems().toSelector())).resolves.toBe(3);
      await expect(
        page.getElementAttribute(chartWrapper.findSeries().get(1).toSelector(), 'aria-label')
      ).resolves.toEqual('Happiness');
      await expect(
        page.getElementAttribute(chartWrapper.findSeries().get(2).toSelector(), 'aria-label')
      ).resolves.toEqual('Calories');
      await expect(
        page.getElementAttribute(chartWrapper.findSeries().get(3).toSelector(), 'aria-label')
      ).resolves.toEqual('Threshold');
    })
  );
});

describe('Series', () => {
  test(
    'grouped bar chart can be highlighted with keyboard',
    setupTest('#/bar-chart/test', async page => {
      await page.click('#focus-target');
      await page.keys(['Tab', 'Tab', 'ArrowRight']);

      // First group is highlighted
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Potatoes');
      await expect(page.getText(popoverContentSelector())).resolves.toContain('Calories\n77');

      // Move horizontally to the last group
      await page.keys(['ArrowLeft']);
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Oranges');
      await expect(page.getText(popoverContentSelector())).resolves.toContain('Calories\n47');

      // Moving down does nothing because there is only one series
      await page.keys(['ArrowDown']);
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Oranges');

      // Tab to the next chart
      await page.keys(['Tab', 'Tab', 'Tab', 'Tab', 'ArrowRight']);
      await expect(page.getText(popoverHeaderSelector(groupedBarWrapper))).resolves.toContain('Apples');
      await expect(page.getText(popoverContentSelector(groupedBarWrapper))).resolves.toContain('John\n5');
      await expect(page.getText(popoverContentSelector(groupedBarWrapper))).resolves.toContain('Jane\n2');
      await expect(page.getText(popoverContentSelector(groupedBarWrapper))).resolves.toContain('Joe\n3');
      await expect(page.getText(popoverContentSelector(groupedBarWrapper))).resolves.toContain('Threshold\n9');

      // Move vertically to the second group
      await page.keys(['ArrowRight']);
      await expect(page.getText(popoverHeaderSelector(groupedBarWrapper))).resolves.toContain('Oranges');
      await expect(page.getText(popoverContentSelector(groupedBarWrapper))).resolves.toContain('John\n3');
      await expect(page.getText(popoverContentSelector(groupedBarWrapper))).resolves.toContain('Jane\n2');
    })
  );

  test(
    'stacked bar chart can be highlighted with keyboard',
    setupTest('#/bar-chart/test', async page => {
      // Scroll down to the other charts
      await page.windowScrollTo({ top: 650 });

      await page.click('#focus-target-2');
      await page.keys(['Tab', 'Tab']);
      await page.keys(['ArrowRight', 'ArrowRight']);

      // Second group is highlighted
      await expect(page.getText(popoverHeaderSelector(stackedBarWrapper))).resolves.toContain('Sep 26, 02:00');
      await expect(page.getText(popoverContentSelector(stackedBarWrapper))).resolves.toContain('Site 1\n374991');
      await expect(page.getText(popoverContentSelector(stackedBarWrapper))).resolves.toContain('Site 2\n432909');
      await expect(page.getText(popoverContentSelector(stackedBarWrapper))).resolves.toContain('Site 6\n99291');

      // Moving vertically does nothing because it's all bars
      await page.keys(['ArrowTop']);
      await expect(page.getText(popoverHeaderSelector(stackedBarWrapper))).resolves.toContain('Sep 26, 02:00');

      // Moving to the next group
      await page.keys(['ArrowRight']);
      await expect(page.getText(popoverHeaderSelector(stackedBarWrapper))).resolves.toContain('Sep 26, 04:00');
      await expect(page.getText(popoverContentSelector(stackedBarWrapper))).resolves.toContain('Site 1\n430357');
    })
  );

  test(
    'horizontal bar chart can be highlighted with keyboard',
    setupTest('#/bar-chart/test', async page => {
      // Scroll down to the other charts
      await page.windowScrollTo({ top: 650 });

      await page.click('#focus-target-2');
      await page.keys(['Tab', 'Tab', 'Tab', 'Tab', 'Tab', 'ArrowRight']);

      // First group is highlighted
      await expect(page.getText(popoverHeaderSelector(horizontalBarWrapper))).resolves.toContain('Apples');
      await expect(page.getText(popoverContentSelector(horizontalBarWrapper))).resolves.toContain('John\n5');
      await expect(page.getText(popoverContentSelector(horizontalBarWrapper))).resolves.toContain('Jane\n2');
      await expect(page.getText(popoverContentSelector(horizontalBarWrapper))).resolves.toContain('Joe\n3');

      // Move to the last group
      await page.keys(['ArrowLeft']);
      await expect(page.getText(popoverHeaderSelector(horizontalBarWrapper))).resolves.toContain('Bananas');
      await expect(page.getText(popoverContentSelector(horizontalBarWrapper))).resolves.toContain('John\n2');
      await expect(page.getText(popoverContentSelector(horizontalBarWrapper))).resolves.toContain('Jane\n1');
      await expect(page.getText(popoverContentSelector(horizontalBarWrapper))).resolves.toContain('Joe\n2');
    })
  );

  test(
    'mixed bar/line chart can be highlighted with keyboard',
    setupTest('#/mixed-line-bar-chart/test', async page => {
      await page.click('#focus-target');
      await page.keys(['Tab', 'Tab', 'ArrowRight']);

      // First group is highlighted
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Potatoes');
      await expect(page.getText(popoverContentSelector())).resolves.toContain('Happiness\n300');
      await expect(page.getText(popoverContentSelector())).resolves.toContain('Calories\n77');
      await expect(page.getText(popoverContentSelector())).resolves.toContain('Threshold\n420');

      // Move horizontally (to a group that has a data gap in the bar series)
      await page.keys(['ArrowRight']);
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Chocolate');
      await expect(page.getText(popoverContentSelector())).resolves.toContain('Calories\n546');
      await expect(page.getText(popoverContentSelector())).resolves.toContain('Threshold\n420');
      await expect(page.getText(popoverContentSelector())).resolves.not.toContain('Happiness');

      // Moving vertically does nothing because the chart contains bars
      await page.keys(['ArrowDown']);
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Chocolate');
      await expect(page.getText(popoverContentSelector())).resolves.toContain('Calories\n546');
      await expect(page.isExisting(highlightedSeriesSelector())).resolves.toBeFalsy();

      // Move right until looping back to the first group
      await page.keys(['ArrowRight']);
      await page.keys(['ArrowRight']);
      await page.keys(['ArrowRight']);
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Potatoes');
      await expect(page.getText(popoverContentSelector())).resolves.toContain('Happiness\n300');
      await expect(page.getText(popoverContentSelector())).resolves.toContain('Calories\n77');
      await expect(page.getText(popoverContentSelector())).resolves.toContain('Threshold\n420');
    })
  );

  test(
    'clicking outside of the chart removes all highlights for pinned element',
    setupTest('#/bar-chart/test', async page => {
      // Click on it to reveal the dismiss button
      await page.hoverElement(chartWrapper.findBarGroups().get(3).toSelector());
      await page.click(chartWrapper.toSelector());
      await expect(page.isDisplayed(dimmedElementsSelector())).resolves.toBe(true);

      await page.click('#focus-target');
      await expect(page.isDisplayed(dimmedElementsSelector())).resolves.toBe(false);
    })
  );
});

describe('Details popover', () => {
  test(
    'shows on hover in bar charts',
    setupTest('#/bar-chart/test', async page => {
      // Hover over third group in the first chart
      await page.hoverElement(chartWrapper.findBarGroups().get(3).toSelector());
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Chocolate');
      await expect(page.getText(popoverContentSelector())).resolves.toContain('Calories\n546');

      // Hover over third group in the second chart
      await page.hoverElement(groupedBarWrapper.findBarGroups().get(3).toSelector());
      await expect(page.getText(popoverHeaderSelector(groupedBarWrapper))).resolves.toContain('Pears');
      await expect(page.getText(popoverContentSelector(groupedBarWrapper))).resolves.toContain('John\n4');
      await expect(page.getText(popoverContentSelector(groupedBarWrapper))).resolves.toContain('Jane\n3');
      await expect(page.getText(popoverContentSelector(groupedBarWrapper))).resolves.toContain('Threshold\n9');

      // Scroll down to the other charts
      await page.windowScrollTo({ top: 650 });

      // Hover over last group in the third chart
      await page.hoverElement(stackedBarWrapper.findBarGroups().get(5).toSelector());
      await expect(page.getText(popoverHeaderSelector(stackedBarWrapper))).resolves.toContain('Sep 26, 08:00');
      await expect(page.getText(popoverContentSelector(stackedBarWrapper))).resolves.toContain('Site 1\n464442');
      await expect(page.getText(popoverContentSelector(stackedBarWrapper))).resolves.toContain('Site 2\n485630');
      await expect(page.getText(popoverContentSelector(stackedBarWrapper))).resolves.toContain('Site 6\n59321');

      // Hover over second group in the fourth chart
      await page.hoverElement(horizontalBarWrapper.findBarGroups().get(2).toSelector());
      await expect(page.getText(popoverHeaderSelector(horizontalBarWrapper))).resolves.toContain('Oranges');
      await expect(page.getText(popoverContentSelector(horizontalBarWrapper))).resolves.toContain('John\n3');
      await expect(page.getText(popoverContentSelector(horizontalBarWrapper))).resolves.toContain('Jane\n2');
      await expect(page.getText(popoverContentSelector(horizontalBarWrapper))).resolves.toContain('Joe\n4');
    })
  );

  test(
    'shows on hover in a mixed line/bar chart inside modal',
    setupTest('#/mixed-line-bar-chart/in-modal', async page => {
      // Hover over first group
      await page.hoverElement(chartWrapper.findBarGroups().get(1).toSelector());
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Potatoes');
    })
  );

  test(
    'shows on hover in a mixed line/bar chart',
    setupTest('#/mixed-line-bar-chart/test', async page => {
      // Hover over first group
      await page.hoverElement(chartWrapper.findBarGroups().get(1).toSelector());
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Potatoes');
      await expect(page.getText(popoverContentSelector())).resolves.toContain('Happiness\n300');
      await expect(page.getText(popoverContentSelector())).resolves.toContain('Calories\n77');
      await expect(page.getText(popoverContentSelector())).resolves.toContain('Threshold\n420');

      // remove hover over the first element to avoid hovering over a popover
      await page.hoverElement('body');

      // Hover over second group
      await page.hoverElement(chartWrapper.findBarGroups().get(2).toSelector());
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Chocolate');
      await expect(page.getText(popoverContentSelector())).resolves.toContain('Calories\n546');
      await expect(page.getText(popoverContentSelector())).resolves.toContain('Threshold\n420');
      await expect(page.getText(popoverContentSelector())).resolves.not.toContain('Happiness');
    })
  );

  test(
    'can be pinned and unpinned in a bar chart with mouse',
    setupTest('#/bar-chart/test', async page => {
      // Hover over third group in the first chart
      await page.hoverElement(chartWrapper.findBarGroups().get(3).toSelector());
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Chocolate');
      await expect(page.isDisplayed(popoverDismissSelector())).resolves.toBe(false);

      // Click on it to reveal the dismiss button
      await page.click(chartWrapper.toSelector());
      await expect(page.isDisplayed(popoverDismissSelector())).resolves.toBe(true);
      await page.waitForAssertion(() => expect(page.isFocused(popoverDismissSelector())).resolves.toBe(true));

      // Hovering a different group does not change the popover
      await page.hoverElement(chartWrapper.findBarGroups().get(1).toSelector());
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Chocolate');

      // Click dismiss to unpin
      await page.click(popoverDismissSelector());
      await expect(page.isDisplayed(popoverDismissSelector())).resolves.toBe(false);
      await expect(page.isDisplayed(popoverHeaderSelector())).resolves.toBe(false);
    })
  );

  test(
    'can be pinned and unpinned in a chart with mouse when rendered inside tabs',
    setupTest('#/mixed-line-bar-chart/in-tabs', async page => {
      // Hover over third group in the first chart
      await page.hoverElement(chartWrapper.findBarGroups().get(3).toSelector());
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Chocolate');
      await expect(page.isDisplayed(popoverDismissSelector())).resolves.toBe(false);

      // Click on it to reveal the dismiss button
      await page.click(chartWrapper.toSelector());
      await expect(page.isDisplayed(popoverDismissSelector())).resolves.toBe(true);
      await page.waitForAssertion(() => expect(page.isFocused(popoverDismissSelector())).resolves.toBe(true));

      // Click inside popover to ensure it remains visible.
      await page.click(popoverContentSelector());
      await expect(page.isDisplayed(popoverDismissSelector())).resolves.toBe(true);

      // Ensure the next focus target is the dismiss button.
      await page.keys(['Tab']);
      await page.waitForAssertion(() => expect(page.isFocused(popoverDismissSelector())).resolves.toBe(true));

      // Click dismiss to unpin
      await page.click(popoverDismissSelector());
      await expect(page.isDisplayed(popoverDismissSelector())).resolves.toBe(false);
    })
  );

  test(
    'can be hidden after hover by pressing Escape',
    setupTest('#/mixed-line-bar-chart/test', async page => {
      // Hover over first group
      await page.hoverElement(chartWrapper.findBarGroups().get(1).toSelector());
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Potatoes');

      // Pressing escape should hide the popover
      await page.keys(['Escape']);
      await expect(page.isDisplayed(popoverDismissSelector())).resolves.toBe(false);
      await expect(page.isDisplayed(popoverHeaderSelector())).resolves.toBe(false);
    })
  );

  test(
    'can be hidden after keyboard navigation by pressing Escape',
    setupTest('#/bar-chart/test', async page => {
      // Navigate first group in the first chart
      await page.click('#focus-target');
      await page.keys(['Tab', 'Tab', 'ArrowRight']);
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Potatoes');

      // Pressing Escape should close the popover
      await page.keys(['Escape']);
      await expect(page.isDisplayed(popoverHeaderSelector())).resolves.toBe(false);
      await expect(page.isDisplayed(popoverDismissSelector())).resolves.toBe(false);
    })
  );

  test(
    'can be hidden by moving focus away',
    setupTest('#/mixed-line-bar-chart/test', async page => {
      await page.click('#focus-target');
      await page.keys(['Tab', 'Tab', 'ArrowRight']);
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Potatoes');
      await page.keys(['Tab']);
      expect(await page.getFocusedElementText()).toBe('Filter by Potatoes');
      await page.keys(['Tab']);
      expect(await page.getFocusedElementText()).toBe('Happiness');
      await expect(page.isDisplayed(popoverContentSelector())).resolves.toBe(false);
    })
  );

  test(
    'tabbing from the popover back to the chart keeps the highlights',
    setupTest('#/bar-chart/test', async page => {
      await page.click('#focus-target');
      await page.keys(['Tab', 'Tab', 'ArrowRight']);

      // First group is highlighted
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Potatoes');

      // Tab into the popover
      await page.keys(['Tab']);
      await expect(
        page.isFocused(chartWrapper.findDetailPopover().findContent().findButton().toSelector())
      ).resolves.toBe(true);

      // Tab back into the chart
      await page.keys(['Shift', 'Tab', 'Shift']);
      await expect(
        page.isFocused(chartWrapper.findDetailPopover().findContent().findButton().toSelector())
      ).resolves.toBe(false);

      // First group is still highlighted
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Potatoes');
    })
  );

  test(
    'can be pinned by clicking on chart background and dismissed by clicking outside chart area in line chart',
    setupTest('#/line-chart/test', async page => {
      // Hovers to open popover
      await page.hoverElement(chartWrapper.findChart().toSelector());
      // Clicks background to pin
      await page.click(chartWrapper.findChart().toSelector());
      // Pinned popover
      await expect(page.isDisplayed(popoverDismissSelector())).resolves.toBe(true);
      await page.waitForAssertion(() => expect(page.isFocused(popoverDismissSelector())).resolves.toBe(true));

      // Clicking outside the chart area
      await page.click(filterWrapper.findDropdown().toSelector());
      // Popover dismissed
      await expect(page.isDisplayed(popoverContentSelector())).resolves.toBe(false);
    })
  );

  test(
    'can be pinned and unpinned in a bar chart with keyboard',
    setupTest('#/bar-chart/test', async page => {
      // Hover over first group in the first chart
      await page.click('#focus-target');
      await page.keys(['Tab', 'Tab', 'ArrowRight']);
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Potatoes');
      await expect(page.isDisplayed(popoverDismissSelector())).resolves.toBe(false);
      await page.waitForAssertion(() =>
        expect(page.isFocused(chartWrapper.findApplication().toSelector())).resolves.toBe(true)
      );

      // Press enter to reveal the dismiss button
      await page.keys(['Enter']);
      await expect(page.isDisplayed(popoverDismissSelector())).resolves.toBe(true);
      await page.waitForAssertion(() => expect(page.isFocused(popoverDismissSelector())).resolves.toBe(true));

      // Press dismiss to unpin
      await page.keys(['Enter']);
      await expect(page.isDisplayed(popoverDismissSelector())).resolves.toBe(false);
      await page.waitForAssertion(() =>
        expect(page.isFocused(chartWrapper.findApplication().toSelector())).resolves.toBe(true)
      );
    })
  );

  test(
    'scrolls if necessary on click',
    setupTest('#/bar-chart/drilldown', async page => {
      await page.setWindowSize({ width: 360, height: 650 });
      const barChart = createWrapper().findBarChart();
      const barGroup = barChart.findBarGroups().get(1).toSelector();
      // The page can be shorter than the scroll offset until the chart has rendered.
      await page.waitForVisible(barGroup);
      await page.windowScrollTo({ top: 150 });
      await expect(page.getWindowScroll().then(s => s.top)).resolves.toBe(150);
      await page.clickBarGroup(barGroup);
      await page.waitForVisible(barChart.findDetailPopover().toSelector());
      await expect(page.getText(barChart.findDetailPopover().findHeader().toSelector())).resolves.toContain('Apr 2023');
      await expect(page.getWindowScroll().then(s => s.top)).resolves.toBe(0);
    })
  );

  test(
    'does not scroll on hover',
    setupTest('#/bar-chart/drilldown', async page => {
      await page.setWindowSize({ width: 360, height: 650 });
      const barChart = createWrapper().findBarChart();
      const barGroup = barChart.findBarGroups().get(1).toSelector();
      // The page can be shorter than the scroll offset until the chart has rendered.
      await page.waitForVisible(barGroup);
      await page.windowScrollTo({ top: 150 });
      await expect(page.getWindowScroll().then(s => s.top)).resolves.toBe(150);
      await page.hoverElement(barGroup);
      await page.waitForVisible(barChart.findDetailPopover().toSelector());
      await expect(page.getText(barChart.findDetailPopover().findHeader().toSelector())).resolves.toContain('Apr 2023');

      // Explanation: when a series is hovered we expect no extra scroll, so the page's scroll should stay at 150px.
      // However, Webdriver automatically performs scroll adjustments when hovering to make the element fit the screen,
      // so we give it a small extra allowance.
      await expect(page.getWindowScroll().then(s => s.top)).resolves.toBeGreaterThanOrEqual(150);
      await expect(page.getWindowScroll().then(s => s.top)).resolves.toBeLessThan(250);
    })
  );

  test(
    'scrolls if necessary on click inside a scrollable container',
    setupTest('#/bar-chart/in-modal', async page => {
      await page.setWindowSize({ width: 360, height: 650 });
      const wrapper = createWrapper();
      await page.click(wrapper.findButton().toSelector());
      const modalSelector = wrapper.findModal().toSelector();
      const modalTop = (await page.getBoundingBox(wrapper.findModal().findHeader().toSelector())).top;
      await page.elementScrollTo(modalSelector, { left: 0, top: 400 });
      await expect(page.getElementScroll(modalSelector)).resolves.toEqual({ left: 0, top: 400 });
      const barChart = wrapper.findBarChart();
      const barGroup = barChart.findBarGroups().get(1).toSelector();
      // A click that arrives before the chart has rendered the hover state only opens the popover instead of pinning
      // it. WebDriver moves and clicks within a few milliseconds, so wait for the hover popover first.
      await page.hoverElement(barGroup);
      await page.waitForVisible(barChart.findDetailPopover().toSelector());
      await page.clickBarGroup(barGroup);
      await page.waitForVisible(barChart.findDetailPopover().findDismissButton().toSelector());
      await expect(page.getText(barChart.findDetailPopover().findHeader().toSelector())).resolves.toContain('Apr 2023');
      await expect(page.getElementScroll(modalSelector)).resolves.toEqual({ left: 0, top: modalTop });
    })
  );

  describe('keeps the popover position when it resizes due to interacting with the popover itself', () => {
    test.each(['hover', 'click', 'keyboard'])('Interaction type: %s', interactionType =>
      setupPopoverPositionTest(async page => {
        await page.setWindowSize({ width: 900, height: 550 });
        await page.openPopoverOnBarGroup(1, interactionType);
        const popover = page.findDetailPopover();
        await expect(page.isDisplayed(popover.toSelector())).resolves.toBe(true);
        const initialRect = await page.getPopoverRect();
        await page.click(popover.findContent().findExpandableSection().toSelector());
        const newRect = await page.getPopoverRect();
        // Verify that the popover actually got bigger after the interaction,
        // but that it didn't change its position nonetheless.
        expect(newRect.height).toBeGreaterThan(initialRect.height);
        expect(newRect.top).toEqual(initialRect.top);
      })()
    );
  });

  test(
    'Allow mouse to enter popover when a group is hovering over a point',
    setupTest('#/mixed-line-bar-chart/test', async page => {
      // Hover over first group
      await page.hoverElement(chartWrapper.findBarGroups().get(1).toSelector());
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Potatoes');

      await page.hoverElement(chartWrapper.findDetailPopover().findHeader().toSelector());
      await expect(page.getText(popoverHeaderSelector())).resolves.toContain('Potatoes');
    })
  );

  test(
    'Should still open popver when focus move out then move in again with keyboard',
    setupTest('#/bar-chart/test', async page => {
      await page.click('#focus-target');
      // Should open popver when focus on a bar with keyboard
      await page.keys(['Tab', 'Tab', 'ArrowRight']);
      await expect(page.isDisplayed(popoverContentSelector())).resolves.toBe(true);
      // Should close popver when lose focus
      await page.keys(['Tab', 'Tab']);
      await expect(page.isDisplayed(popoverContentSelector())).resolves.toBe(false);
      // Should open popver when move focus back to the bar
      await page.keys(['Shift', 'Tab', 'ArrowRight']);
      await expect(page.isDisplayed(popoverContentSelector())).resolves.toBe(true);
    })
  );
});

describe('Chart container', () => {
  test(
    'Series with computed domain do not overflow',
    setupTest('#/mixed-line-bar-chart/test', async page => {
      const seriesSVGBox = await page.getBoundingBox(seriesSVGSelector(computedDomainChartWrapper));

      const numberOfSeries = await page.getElementsCount(computedDomainChartWrapper.findSeries().toSelector());

      for (let i = 0; i < numberOfSeries; i++) {
        const seriesBox = await page.getBoundingBox(
          computedDomainChartWrapper
            .findSeries()
            .get(i + 1)
            .toSelector()
        );

        expect(seriesSVGBox.top).toBeLessThanOrEqual(seriesBox.top);
        expect(seriesSVGBox.right).toBeGreaterThanOrEqual(seriesBox.right);
        expect(seriesSVGBox.bottom).toBeGreaterThanOrEqual(seriesBox.bottom);
        expect(seriesSVGBox.left).toBeLessThanOrEqual(seriesBox.left);
      }
    })
  );
});
