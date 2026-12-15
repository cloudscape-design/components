// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useEffect, useState } from 'react';
import { act, fireEvent, render } from '@testing-library/react';

import { warnOnce } from '@cloudscape-design/component-toolkit/internal';

import '../../__a11y__/to-validate-a11y';
import Carousel, { CarouselProps } from '../../../lib/components/carousel';
import Header from '../../../lib/components/header';
import TestI18nProvider from '../../../lib/components/i18n/testing';
import { KeyCode } from '../../../lib/components/internal/keycode';
import createWrapper from '../../../lib/components/test-utils/dom';

import styles from '../../../lib/components/carousel/styles.css.js';
import liveRegionStyles from '../../../lib/components/live-region/test-classes/styles.css.js';

let mockContainerWidth: number | null = null;

jest.mock('@cloudscape-design/component-toolkit', () => ({
  ...jest.requireActual('@cloudscape-design/component-toolkit'),
  useContainerQuery: (mapFn: (entry: { contentBoxWidth: number }) => unknown) => [
    mockContainerWidth === null ? null : mapFn({ contentBoxWidth: mockContainerWidth }),
    () => {},
  ],
}));

jest.mock('@cloudscape-design/component-toolkit/internal', () => ({
  ...jest.requireActual('@cloudscape-design/component-toolkit/internal'),
  warnOnce: jest.fn(),
}));

const i18nStrings: CarouselProps.I18nStrings = {
  carouselAriaRoleDescription: 'carousel',
  itemAriaRoleDescription: 'slide',
  previousButtonAriaLabel: 'Previous',
  nextButtonAriaLabel: 'Next',
  pauseButtonAriaLabel: 'Pause',
  playButtonAriaLabel: 'Play',
  pageIndicatorsAriaLabel: 'Choose page',
  pageIndicatorAriaLabel: pageNumber => `Page ${pageNumber}`,
  pagesCompactText: ({ currentPage, pagesCount }) => `${currentPage} of ${pagesCount}`,
};

function createItems(count: number): CarouselProps.Item[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `item-${index + 1}`,
    label: `Item ${index + 1}`,
    content: <a href="#">Content {index + 1}</a>,
  }));
}

function renderCarousel(props: Partial<CarouselProps> = {}) {
  const { container, rerender } = render(
    <Carousel ariaLabel="Featured" items={createItems(4)} i18nStrings={i18nStrings} {...props} />
  );
  return { container, wrapper: createWrapper(container).findCarousel()!, rerender };
}

type Wrapper = ReturnType<typeof renderCarousel>['wrapper'];

function liveRegionText(wrapper: Wrapper) {
  return wrapper.find(`.${liveRegionStyles.root}`)!.getElement().textContent;
}

function activeItemIds(wrapper: Wrapper) {
  return wrapper.findActiveItems().map(item => item.getElement().dataset.testid);
}

beforeEach(() => {
  mockContainerWidth = null;
  jest.useRealTimers();
  jest.mocked(warnOnce).mockClear();
});

describe('items and pages', () => {
  test('shows one item per page by default', () => {
    const { wrapper } = renderCarousel();
    expect(wrapper.findItems()).toHaveLength(4);
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
    expect(wrapper.findPageIndicators()).toHaveLength(4);
  });

  test('names each item by its label with the slide role description', () => {
    const { wrapper } = renderCarousel();
    const item = wrapper.findItemById('item-2')!.getElement();
    expect(item).toHaveAttribute('role', 'group');
    expect(item).toHaveAttribute('aria-roledescription', 'slide');
    expect(item).toHaveAttribute('aria-label', 'Item 2');
  });

  test('groups items using the narrowest itemsPerPage entry before the width is measured', () => {
    const { wrapper } = renderCarousel({
      items: createItems(5),
      itemsPerPage: [{ items: 2 }, { minWidth: 600, items: 3 }],
    });
    expect(activeItemIds(wrapper)).toEqual(['item-1', 'item-2']);
    expect(wrapper.findPageIndicators()).toHaveLength(3);
  });

  test('uses the itemsPerPage entry with the largest minWidth that fits the carousel width', () => {
    mockContainerWidth = 700;
    const { wrapper } = renderCarousel({
      items: createItems(7),
      itemsPerPage: [{ items: 1 }, { minWidth: 600, items: 3 }, { minWidth: 900, items: 4 }],
    });
    expect(activeItemIds(wrapper)).toEqual(['item-1', 'item-2', 'item-3']);
    expect(wrapper.findPageIndicators()).toHaveLength(3);
  });

  test('hides items that are not shown from screen readers and the Tab order', () => {
    const { wrapper } = renderCarousel();
    expect(wrapper.findItemById('item-1')!.getElement().closest('[inert]')).toBeNull();
    expect(wrapper.findItemById('item-2')!.getElement().closest('[inert]')).not.toBeNull();
  });
});

describe('item state', () => {
  test('keeps item state and focus when the number of items per page changes', () => {
    const mounts: Record<string, number> = {};
    function Stateful({ id }: { id: string }) {
      const [value, setValue] = useState('');
      useEffect(() => {
        mounts[id] = (mounts[id] ?? 0) + 1;
      }, [id]);
      return <input aria-label={id} value={value} onChange={event => setValue(event.target.value)} />;
    }
    const items = createItems(4).map(item => ({ ...item, content: <Stateful id={item.id} /> }));
    const itemsPerPage = [{ items: 1 }, { minWidth: 600, items: 2 }];
    mockContainerWidth = 300;
    const { container, wrapper, rerender } = renderCarousel({ items, itemsPerPage });
    const input = () => container.querySelector('input[aria-label="item-2"]') as HTMLInputElement;
    wrapper.findNextButton().click();
    input().focus();
    fireEvent.change(input(), { target: { value: 'typed text' } });

    mockContainerWidth = 800;
    rerender(<Carousel ariaLabel="Featured" items={items} itemsPerPage={itemsPerPage} i18nStrings={i18nStrings} />);
    expect(mounts['item-2']).toBe(1);
    expect(input().value).toBe('typed text');
    expect(document.activeElement).toBe(input());
    expect(activeItemIds(wrapper)).toEqual(['item-1', 'item-2']);
  });
});

describe('activeItemId and onChange', () => {
  test('shows the page that contains activeItemId', () => {
    const { wrapper } = renderCarousel({
      items: createItems(6),
      itemsPerPage: [{ items: 3 }],
      activeItemId: 'item-5',
      onChange: () => {},
    });
    expect(activeItemIds(wrapper)).toEqual(['item-4', 'item-5', 'item-6']);
  });

  test('shows the first page when no item has activeItemId', () => {
    const { wrapper } = renderCarousel({ activeItemId: 'missing', onChange: () => {} });
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
  });

  test('fires onChange with the first item of the new page', () => {
    const onChange = jest.fn();
    const { wrapper } = renderCarousel({ items: createItems(6), itemsPerPage: [{ items: 2 }], onChange });
    wrapper.findNextButton().click();
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ detail: { activeItemId: 'item-3' } }));
    expect(activeItemIds(wrapper)).toEqual(['item-3', 'item-4']);
  });

  test('does not change page in controlled mode until activeItemId changes', () => {
    const onChange = jest.fn();
    const { wrapper, rerender } = renderCarousel({ activeItemId: 'item-1', onChange });
    wrapper.findNextButton().click();
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ detail: { activeItemId: 'item-2' } }));
    expect(activeItemIds(wrapper)).toEqual(['item-1']);

    rerender(
      <Carousel
        ariaLabel="Featured"
        items={createItems(4)}
        i18nStrings={i18nStrings}
        activeItemId="item-2"
        onChange={onChange}
      />
    );
    expect(activeItemIds(wrapper)).toEqual(['item-2']);
  });

  test('keeps the active item visible when the items per page change', () => {
    mockContainerWidth = 300;
    const itemsPerPage = [{ items: 1 }, { minWidth: 600, items: 3 }];
    const { wrapper, rerender } = renderCarousel({ items: createItems(6), itemsPerPage });
    wrapper.findNextButton().click();
    wrapper.findNextButton().click();
    wrapper.findNextButton().click();
    expect(activeItemIds(wrapper)).toEqual(['item-4']);

    mockContainerWidth = 800;
    rerender(
      <Carousel ariaLabel="Featured" items={createItems(6)} i18nStrings={i18nStrings} itemsPerPage={itemsPerPage} />
    );
    expect(activeItemIds(wrapper)).toEqual(['item-4', 'item-5', 'item-6']);
  });
});

describe('previous, next and loop', () => {
  test('wraps around by default', () => {
    const { wrapper } = renderCarousel();
    wrapper.findPreviousButton().click();
    expect(activeItemIds(wrapper)).toEqual(['item-4']);
    wrapper.findNextButton().click();
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
  });

  test('disables previous and next at the ends when loop is false', () => {
    const { wrapper } = renderCarousel({ items: createItems(2), loop: false });
    expect(wrapper.findPreviousButton().isDisabled()).toBe(true);
    expect(wrapper.findNextButton().isDisabled()).toBe(false);
    wrapper.findNextButton().click();
    expect(wrapper.findPreviousButton().isDisabled()).toBe(false);
    expect(wrapper.findNextButton().isDisabled()).toBe(true);
  });

  test('keeps focus on next when it becomes disabled on the last page', () => {
    const { wrapper } = renderCarousel({ items: createItems(2), loop: false });
    const next = wrapper.findNextButton();
    next.focus();
    next.click();
    expect(next.getElement()).toHaveAttribute('aria-disabled', 'true');
    expect(document.activeElement).toBe(next.getElement());
    next.click();
    expect(activeItemIds(wrapper)).toEqual(['item-2']);
  });

  test('disables previous and next when there is only one page', () => {
    const { wrapper } = renderCarousel({ items: createItems(1) });
    expect(wrapper.findPreviousButton().isDisabled()).toBe(true);
    expect(wrapper.findNextButton().isDisabled()).toBe(true);
    expect(wrapper.findPageIndicators()).toHaveLength(0);
  });

  test('uses the same DOM order for both controls positions: items, play/pause, previous, dots, next', () => {
    for (const controlsPosition of ['bottom', 'sides'] as const) {
      const { wrapper } = renderCarousel({ autoRotate: true, controlsPosition });
      const root = wrapper.getElement();
      const order = [
        wrapper.findItems()[0].getElement(),
        wrapper.findPlayPauseButton()!.getElement(),
        wrapper.findPreviousButton().getElement(),
        wrapper.findPageIndicators()[0].getElement(),
        wrapper.findNextButton().getElement(),
      ];
      const positions = order.map(element => Array.from(root.querySelectorAll('*')).indexOf(element));
      expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    }
  });
});

describe('page indicators', () => {
  test('dots are a tab list with one Tab stop', () => {
    const { wrapper } = renderCarousel();
    const tablist = wrapper.find('[role="tablist"]')!.getElement();
    expect(tablist).toHaveAttribute('aria-label', 'Choose page');
    const indicators = wrapper.findPageIndicators().map(indicator => indicator.getElement());
    expect(indicators.map(indicator => indicator.tabIndex)).toEqual([0, -1, -1, -1]);
    expect(indicators[1]).toHaveAttribute('aria-label', 'Page 2');
    expect(wrapper.findActivePageIndicator()!.getElement()).toBe(indicators[0]);
  });

  test('clicking a dot shows its page', () => {
    const { wrapper } = renderCarousel();
    wrapper.findPageIndicatorByIndex(3)!.click();
    expect(activeItemIds(wrapper)).toEqual(['item-3']);
  });

  test('arrow keys, Home and End move between pages and wrap around', () => {
    const { wrapper } = renderCarousel({ loop: false });
    const first = wrapper.findPageIndicatorByIndex(1)!;
    first.keydown(KeyCode.left);
    expect(activeItemIds(wrapper)).toEqual(['item-4']);
    wrapper.findActivePageIndicator()!.keydown(KeyCode.home);
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
    wrapper.findActivePageIndicator()!.keydown(KeyCode.end);
    expect(activeItemIds(wrapper)).toEqual(['item-4']);
    expect(document.activeElement).toBe(wrapper.findPageIndicatorByIndex(4)!.getElement());
  });

  test('right arrow moves to the next page and focuses its dot', () => {
    const { wrapper } = renderCarousel();
    wrapper.findPageIndicatorByIndex(1)!.keydown(KeyCode.right);
    expect(activeItemIds(wrapper)).toEqual(['item-2']);
    expect(document.activeElement).toBe(wrapper.findPageIndicatorByIndex(2)!.getElement());
  });

  test('clicking the dot of the current page does nothing', () => {
    const onChange = jest.fn();
    const { wrapper } = renderCarousel({ onChange });
    wrapper.findPageIndicatorByIndex(1)!.click();
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('numbers show the page text and no dots', () => {
    const { wrapper } = renderCarousel({ pageIndicatorVariant: 'numbers' });
    expect(wrapper.findPageIndicators()).toHaveLength(0);
    expect(wrapper.findPagesCompactText()!.getElement()).toHaveTextContent('1 of 4');
    wrapper.findNextButton().click();
    expect(wrapper.findPagesCompactText()!.getElement()).toHaveTextContent('2 of 4');
  });

  test('shows dots for 7 pages and numbers for 8 pages', () => {
    expect(renderCarousel({ items: createItems(7) }).wrapper.findPageIndicators()).toHaveLength(7);
    const { wrapper } = renderCarousel({ items: createItems(8) });
    expect(wrapper.findPageIndicators()).toHaveLength(0);
    expect(wrapper.findPagesCompactText()!.getElement()).toHaveTextContent('1 of 8');
  });
});

describe('header and accessible name', () => {
  test('header names the carousel', () => {
    const { wrapper } = renderCarousel({ ariaLabel: undefined, header: <Header>Featured items</Header> });
    const root = wrapper.getElement();
    const headerId = wrapper.findHeader()!.getElement().id;
    expect(root).toHaveAttribute('role', 'group');
    expect(root).toHaveAttribute('aria-labelledby', headerId);
    expect(root).toHaveAttribute('aria-roledescription', 'carousel');
  });

  test('ariaLabel takes precedence over the header', () => {
    const { wrapper } = renderCarousel({ ariaLabel: 'Custom', header: <Header>Featured items</Header> });
    expect(wrapper.getElement()).toHaveAttribute('aria-label', 'Custom');
    expect(wrapper.getElement()).not.toHaveAttribute('aria-labelledby');
  });

  test('is a group without a name too', () => {
    const { wrapper } = renderCarousel({ ariaLabel: undefined });
    expect(wrapper.getElement()).toHaveAttribute('role', 'group');
    expect(wrapper.findHeader()).toBeNull();
  });
});

describe('auto-rotation', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  test('does not rotate or show play/pause by default', () => {
    const { wrapper } = renderCarousel();
    expect(wrapper.findPlayPauseButton()).toBeNull();
    act(() => jest.advanceTimersByTime(10000));
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
  });

  test('moves to the next page every 5000 ms by default', () => {
    const onChange = jest.fn();
    const { wrapper } = renderCarousel({ autoRotate: true, onChange });
    act(() => jest.advanceTimersByTime(4999));
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
    act(() => jest.advanceTimersByTime(1));
    expect(activeItemIds(wrapper)).toEqual(['item-2']);
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ detail: { activeItemId: 'item-2' } }));
  });

  test('raises an interval below 5000 to 5000 and warns', () => {
    const { wrapper } = renderCarousel({ autoRotate: true, autoRotateInterval: 1000 });
    expect(warnOnce).toHaveBeenCalledWith('Carousel', expect.stringContaining('minimum is 5000'));
    act(() => jest.advanceTimersByTime(1000));
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
    act(() => jest.advanceTimersByTime(4000));
    expect(activeItemIds(wrapper)).toEqual(['item-2']);
  });

  test('uses the default interval when autoRotateInterval is not a number', () => {
    const { wrapper } = renderCarousel({ autoRotate: true, autoRotateInterval: NaN });
    act(() => jest.advanceTimersByTime(4999));
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
    act(() => jest.advanceTimersByTime(1));
    expect(activeItemIds(wrapper)).toEqual(['item-2']);
  });

  test('uses an interval above the minimum', () => {
    const { wrapper } = renderCarousel({ autoRotate: true, autoRotateInterval: 8000 });
    act(() => jest.advanceTimersByTime(5000));
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
    act(() => jest.advanceTimersByTime(3000));
    expect(activeItemIds(wrapper)).toEqual(['item-2']);
    expect(warnOnce).not.toHaveBeenCalled();
  });

  test('continues from the last page to the first with loop', () => {
    const { wrapper } = renderCarousel({ items: createItems(2), autoRotate: true });
    act(() => jest.advanceTimersByTime(5000));
    act(() => jest.advanceTimersByTime(5000));
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
  });

  test('stops on the last page without loop', () => {
    const { wrapper } = renderCarousel({ items: createItems(2), autoRotate: true, loop: false });
    act(() => jest.advanceTimersByTime(5000));
    act(() => jest.advanceTimersByTime(20000));
    expect(activeItemIds(wrapper)).toEqual(['item-2']);
  });

  test('offers play on the last page without loop, and play starts again from the first page', () => {
    const { wrapper } = renderCarousel({ items: createItems(2), autoRotate: true, loop: false });
    act(() => jest.advanceTimersByTime(5000));
    const button = wrapper.findPlayPauseButton()!;
    expect(button.getElement()).toHaveAttribute('aria-label', 'Play');
    button.click();
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
    expect(button.getElement()).toHaveAttribute('aria-label', 'Pause');
    act(() => jest.advanceTimersByTime(5000));
    expect(activeItemIds(wrapper)).toEqual(['item-2']);
  });

  test('play on the last page without loop starts again without announcing a page', () => {
    const { wrapper } = renderCarousel({ items: createItems(2), autoRotate: true, loop: false });
    act(() => jest.advanceTimersByTime(5000));
    wrapper.findPlayPauseButton()!.click();
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
    expect(wrapper.findPlayPauseButton()!.getElement()).toHaveAttribute('aria-label', 'Pause');
    expect(liveRegionText(wrapper)).toBe('');
  });

  test('pause and play toggle rotation and the button label', () => {
    const { wrapper } = renderCarousel({ autoRotate: true });
    const button = wrapper.findPlayPauseButton()!;
    expect(button.getElement()).toHaveAttribute('aria-label', 'Pause');
    button.click();
    expect(button.getElement()).toHaveAttribute('aria-label', 'Play');
    act(() => jest.advanceTimersByTime(10000));
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
    button.click();
    act(() => jest.advanceTimersByTime(5000));
    expect(activeItemIds(wrapper)).toEqual(['item-2']);
  });

  test('pauses while the pointer is over the carousel', () => {
    const { wrapper } = renderCarousel({ autoRotate: true });
    fireEvent.pointerEnter(wrapper.getElement());
    act(() => jest.advanceTimersByTime(10000));
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
    fireEvent.pointerLeave(wrapper.getElement());
    act(() => jest.advanceTimersByTime(5000));
    expect(activeItemIds(wrapper)).toEqual(['item-2']);
  });

  test('continues with the remaining time after the pointer leaves', () => {
    const { wrapper } = renderCarousel({ autoRotate: true });
    act(() => jest.advanceTimersByTime(3000));
    fireEvent.pointerEnter(wrapper.getElement());
    act(() => jest.advanceTimersByTime(10000));
    fireEvent.pointerLeave(wrapper.getElement());
    act(() => jest.advanceTimersByTime(1999));
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
    act(() => jest.advanceTimersByTime(1));
    expect(activeItemIds(wrapper)).toEqual(['item-2']);
  });

  test('stops the fill where it is while the pointer is over the carousel', () => {
    const { wrapper } = renderCarousel({ autoRotate: true });
    const fill = () => wrapper.findActivePageIndicator()!.findByClassName(styles['indicator-progress'])!.getElement();
    const fillBefore = fill();
    expect(fillBefore.style.animationPlayState).toBe('running');
    fireEvent.pointerEnter(wrapper.getElement());
    expect(fill()).toBe(fillBefore);
    expect(fill().style.animationPlayState).toBe('paused');
    fireEvent.pointerLeave(wrapper.getElement());
    expect(fill()).toBe(fillBefore);
    expect(fill().style.animationPlayState).toBe('running');
  });

  test('waits the full interval again when a controlled parent ignores a rotation change', () => {
    const onChange = jest.fn();
    const { wrapper } = renderCarousel({ autoRotate: true, activeItemId: 'item-1', onChange });
    act(() => jest.advanceTimersByTime(5000));
    expect(onChange).toHaveBeenCalledTimes(1);
    fireEvent.pointerEnter(wrapper.getElement());
    fireEvent.pointerLeave(wrapper.getElement());
    act(() => jest.advanceTimersByTime(4999));
    expect(onChange).toHaveBeenCalledTimes(1);
    act(() => jest.advanceTimersByTime(1));
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  test('starts the full interval again after pause and play', () => {
    const { wrapper } = renderCarousel({ autoRotate: true });
    act(() => jest.advanceTimersByTime(3000));
    wrapper.findPlayPauseButton()!.click();
    wrapper.findPlayPauseButton()!.click();
    act(() => jest.advanceTimersByTime(4999));
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
    act(() => jest.advanceTimersByTime(1));
    expect(activeItemIds(wrapper)).toEqual(['item-2']);
  });

  test('stops when keyboard focus moves into the carousel', () => {
    const { wrapper } = renderCarousel({ autoRotate: true });
    fireEvent.keyDown(document.body, { key: 'Tab' });
    act(() => wrapper.findNextButton().focus());
    act(() => jest.advanceTimersByTime(10000));
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
    expect(wrapper.findPlayPauseButton()!.getElement()).toHaveAttribute('aria-label', 'Play');
  });

  test('pauses on hover after the user pressed play', () => {
    const { wrapper } = renderCarousel({ autoRotate: true });
    const button = wrapper.findPlayPauseButton()!;
    button.click();
    button.click();
    fireEvent.pointerEnter(wrapper.getElement());
    act(() => jest.advanceTimersByTime(10000));
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
    fireEvent.pointerLeave(wrapper.getElement());
    act(() => jest.advanceTimersByTime(5000));
    expect(activeItemIds(wrapper)).toEqual(['item-2']);
  });

  test('keeps rotating when focus moves inside the carousel after pressing play', () => {
    const { wrapper } = renderCarousel({ autoRotate: true });
    fireEvent.keyDown(document.body, { key: 'Tab' });
    act(() => wrapper.findPlayPauseButton()!.focus());
    wrapper.findPlayPauseButton()!.click();
    act(() => wrapper.findPreviousButton().focus());
    act(() => jest.advanceTimersByTime(5000));
    expect(activeItemIds(wrapper)).toEqual(['item-2']);
  });

  test('stops again when keyboard focus moves into the carousel from outside', () => {
    const { wrapper } = renderCarousel({ autoRotate: true });
    fireEvent.keyDown(document.body, { key: 'Tab' });
    act(() => wrapper.findPlayPauseButton()!.focus());
    wrapper.findPlayPauseButton()!.click();
    act(() => wrapper.findPlayPauseButton()!.blur());
    act(() => wrapper.findNextButton().focus());
    act(() => jest.advanceTimersByTime(10000));
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
  });

  test('pauses while the browser tab is in the background', () => {
    const { wrapper } = renderCarousel({ autoRotate: true });
    const setHidden = (hidden: boolean) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
      act(() => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
    };
    setHidden(true);
    act(() => jest.advanceTimersByTime(10000));
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
    setHidden(false);
    act(() => jest.advanceTimersByTime(5000));
    expect(activeItemIds(wrapper)).toEqual(['item-2']);
  });

  test('does not announce page changes by rotation', () => {
    const { wrapper } = renderCarousel({ autoRotate: true });
    act(() => jest.advanceTimersByTime(5000));
    expect(activeItemIds(wrapper)).toEqual(['item-2']);
    expect(liveRegionText(wrapper)).toBe('');
  });
});

describe('announcements', () => {
  test('announces the item labels and page position after a user change', () => {
    const { wrapper } = renderCarousel({ items: createItems(5) });
    expect(liveRegionText(wrapper)).toBe('');
    wrapper.findPageIndicatorByIndex(3)!.click();
    expect(liveRegionText(wrapper)).toBe('Item 3, 3 of 5');
  });

  test('announces every item label on a page with several items', () => {
    const { wrapper } = renderCarousel({ items: createItems(6), itemsPerPage: [{ items: 3 }] });
    wrapper.findNextButton().click();
    expect(liveRegionText(wrapper)).toBe('Item 4, Item 5, Item 6, 2 of 2');
  });

  test('announces each page the user moves to', () => {
    const { wrapper } = renderCarousel({ items: createItems(3) });
    wrapper.findNextButton().click();
    expect(liveRegionText(wrapper)).toBe('Item 2, 2 of 3');
    wrapper.findNextButton().click();
    expect(liveRegionText(wrapper)).toBe('Item 3, 3 of 3');
    wrapper.findPageIndicatorByIndex(2)!.click();
    expect(liveRegionText(wrapper)).toBe('Item 2, 2 of 3');
  });

  test('does not announce a page in controlled mode when the parent does not change activeItemId', () => {
    const { wrapper } = renderCarousel({ activeItemId: 'item-1', onChange: () => {} });
    wrapper.findNextButton().click();
    expect(activeItemIds(wrapper)).toEqual(['item-1']);
    expect(liveRegionText(wrapper)).toBe('');
  });

  test('announces the new page in controlled mode once the parent applies it', () => {
    const onChange = () => {};
    const { wrapper, rerender } = renderCarousel({ activeItemId: 'item-1', onChange });
    wrapper.findNextButton().click();
    expect(liveRegionText(wrapper)).toBe('');
    rerender(
      <Carousel
        ariaLabel="Featured"
        items={createItems(4)}
        i18nStrings={i18nStrings}
        activeItemId="item-2"
        onChange={onChange}
      />
    );
    expect(liveRegionText(wrapper)).toBe('Item 2, 2 of 4');
  });

  test('does not announce a page that the parent shows again in code', () => {
    const onChange = () => {};
    const renderWith = (activeItemId: string) => (
      <Carousel
        ariaLabel="Featured"
        items={createItems(4)}
        i18nStrings={i18nStrings}
        activeItemId={activeItemId}
        onChange={onChange}
      />
    );
    const { wrapper, rerender } = renderCarousel({ activeItemId: 'item-1', onChange });
    wrapper.findNextButton().click();
    rerender(renderWith('item-2'));
    expect(liveRegionText(wrapper)).toBe('Item 2, 2 of 4');
    rerender(renderWith('item-4'));
    expect(liveRegionText(wrapper)).toBe('');
    rerender(renderWith('item-2'));
    expect(liveRegionText(wrapper)).toBe('');
  });

  test('does not announce a page after a resize', () => {
    const itemsPerPage = [{ items: 1 }, { minWidth: 600, items: 2 }];
    mockContainerWidth = 300;
    const { wrapper, rerender } = renderCarousel({ itemsPerPage });
    wrapper.findNextButton().click();
    wrapper.findPreviousButton().click();
    expect(liveRegionText(wrapper)).toBe('Item 1, 1 of 4');
    mockContainerWidth = 800;
    rerender(
      <Carousel ariaLabel="Featured" items={createItems(4)} itemsPerPage={itemsPerPage} i18nStrings={i18nStrings} />
    );
    expect(liveRegionText(wrapper)).toBe('');
  });

  test('does not put aria-live on the items', () => {
    const { wrapper } = renderCarousel();
    expect(wrapper.getElement().querySelector(`[aria-live]:not(.${liveRegionStyles.root} *)`)).toBeNull();
  });

  test('announces renderAriaLive after a user change only', () => {
    const renderAriaLive = jest.fn(
      ({ firstIndex, lastIndex, totalItemsCount }: CarouselProps.LiveAnnouncement) =>
        `Showing items ${firstIndex} to ${lastIndex} of ${totalItemsCount}`
    );
    const { wrapper } = renderCarousel({ items: createItems(5), itemsPerPage: [{ items: 2 }], renderAriaLive });
    expect(renderAriaLive).not.toHaveBeenCalled();
    wrapper.findNextButton().click();
    expect(renderAriaLive).toHaveBeenLastCalledWith({ firstIndex: 3, lastIndex: 4, totalItemsCount: 5 });
    wrapper.findNextButton().click();
    expect(renderAriaLive).toHaveBeenLastCalledWith({ firstIndex: 5, lastIndex: 5, totalItemsCount: 5 });
  });
});

describe('test utils', () => {
  test('findItemById finds an item whose id contains a quote', () => {
    const { wrapper } = renderCarousel({ items: [{ id: 'item"1', label: 'Quoted', content: 'Quoted content' }] });
    expect(wrapper.findItemById('item"1')!.getElement()).toHaveTextContent('Quoted content');
  });
});

describe('fitHeight', () => {
  test('adds the fit-height class', () => {
    const { wrapper } = renderCarousel({ fitHeight: true });
    expect(wrapper.getElement().className).toMatch(/fit-height/);
  });
});

describe('i18n', () => {
  test('reads strings from the i18n provider', () => {
    const { container } = render(
      <TestI18nProvider
        messages={{
          carousel: {
            'i18nStrings.previousButtonAriaLabel': 'Custom previous',
            'i18nStrings.pageIndicatorAriaLabel': 'Custom page {pageNumber}',
            'i18nStrings.pagesCompactText': '{currentPage} / {pagesCount}',
            'i18nStrings.itemAriaRoleDescription': 'custom slide',
          },
        }}
      >
        <Carousel ariaLabel="Featured" items={createItems(3)} />
        <Carousel ariaLabel="Numbers" items={createItems(3)} pageIndicatorVariant="numbers" />
      </TestI18nProvider>
    );
    const [dots, numbers] = createWrapper(container).findAllCarousels();
    expect(dots.findPreviousButton().getElement()).toHaveAttribute('aria-label', 'Custom previous');
    expect(dots.findPageIndicatorByIndex(2)!.getElement()).toHaveAttribute('aria-label', 'Custom page 2');
    expect(dots.findItems()[0].getElement()).toHaveAttribute('aria-roledescription', 'custom slide');
    expect(numbers.findPagesCompactText()!.getElement()).toHaveTextContent('1 / 3');
  });
});

describe('accessibility', () => {
  test.each([
    ['dots', { items: createItems(4) }],
    ['numbers', { items: createItems(4), pageIndicatorVariant: 'numbers' as const }],
    ['sides with auto-rotation', { items: createItems(4), controlsPosition: 'sides' as const, autoRotate: true }],
    ['several items per page', { items: createItems(6), itemsPerPage: [{ items: 3 }] }],
    ['header', { ariaLabel: undefined, header: <Header>Featured items</Header> }],
  ])('passes a11y checks: %s', async (_, props) => {
    const { container } = renderCarousel(props);
    await expect(container).toValidateA11y();
  });
});
