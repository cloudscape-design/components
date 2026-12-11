// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';

import { useContainerQuery } from '@cloudscape-design/component-toolkit';
import { useMergeRefs, useStableCallback, useUniqueId, warnOnce } from '@cloudscape-design/component-toolkit/internal';

import InternalButton from '../button/internal';
import { useInternalI18n } from '../i18n/context';
import { getBaseProps } from '../internal/base-component';
import { fireNonCancelableEvent } from '../internal/events';
import { InternalBaseComponentProps } from '../internal/hooks/use-base-component';
import { useControllable } from '../internal/hooks/use-controllable';
import { isKeyboardInteraction } from '../internal/utils/focus-visible';
import handleKey from '../internal/utils/handle-key';
import InternalLiveRegion from '../live-region/internal';
import { CarouselProps } from './interfaces';
import {
  DEFAULT_AUTO_ROTATE_INTERVAL,
  DEFAULT_ITEMS_PER_PAGE,
  getAutoRotateInterval,
  getItemsPerPage,
  getPageIndex,
  getTargetPage,
  groupIntoPages,
  MAX_DOTS,
  MIN_AUTO_ROTATE_INTERVAL,
} from './utils';

import styles from './styles.css.js';
import testStyles from './test-classes/styles.css.js';

type InternalCarouselProps = CarouselProps & InternalBaseComponentProps;

export default function InternalCarousel({
  items,
  header,
  activeItemId: controlledActiveItemId,
  onChange,
  itemsPerPage = DEFAULT_ITEMS_PER_PAGE,
  controlsPosition = 'bottom',
  pageIndicatorVariant = 'dots',
  loop = true,
  autoRotate = false,
  autoRotateInterval: requestedInterval = DEFAULT_AUTO_ROTATE_INTERVAL,
  fitHeight,
  renderAriaLive,
  ariaLabel,
  ariaLabelledby,
  i18nStrings,
  __internalRootRef,
  ...rest
}: InternalCarouselProps) {
  const baseProps = getBaseProps(rest);
  const i18n = useInternalI18n('carousel');
  const rootRef = useRef<HTMLDivElement>(null);
  const [measuredItemsPerPage, measureRef] = useContainerQuery<number>(
    ({ contentBoxWidth }) => getItemsPerPage(contentBoxWidth, itemsPerPage),
    [itemsPerPage]
  );
  const mergedRef = useMergeRefs(rootRef, measureRef, __internalRootRef);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const indicatorRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const idNamespace = useUniqueId('awsui-carousel-');
  const headerId = `${idNamespace}-header`;

  // Before the first measurement, the entry for the narrowest width is used.
  const itemsPerPageCount = measuredItemsPerPage ?? getItemsPerPage(0, itemsPerPage);
  const pages = groupIntoPages(items, itemsPerPageCount);
  const pagesCount = pages.length;

  if (requestedInterval < MIN_AUTO_ROTATE_INTERVAL) {
    warnOnce(
      'Carousel',
      `You have set \`autoRotateInterval\` to ${requestedInterval}, but the minimum is ${MIN_AUTO_ROTATE_INTERVAL}. The component uses ${MIN_AUTO_ROTATE_INTERVAL} instead.`
    );
  }
  const interval = getAutoRotateInterval(requestedInterval);

  const [activeItemId, setActiveItemId] = useControllable(controlledActiveItemId, onChange, undefined, {
    componentName: 'Carousel',
    controlledProp: 'activeItemId',
    changeHandler: 'onChange',
  });
  const activePage = getPageIndex(items, activeItemId, itemsPerPageCount);

  // The page the user asked for, identified by its first item and the number of items per page. It is announced
  // only while it is the page shown, so a controlled carousel whose parent rejects or delays the change doesn't
  // announce the old page, and a resize or a later change in code doesn't announce anything. Rotation clears it.
  const [announcement, setAnnouncement] = useState<{ itemId: string; itemsPerPage: number } | null>(null);
  const isAnnouncedPageShown =
    announcement !== null &&
    announcement.itemsPerPage === itemsPerPageCount &&
    pages[activePage]?.[0]?.id === announcement.itemId;
  const wasAnnouncedPageShown = useRef(false);
  useEffect(() => {
    if (isAnnouncedPageShown) {
      wasAnnouncedPageShown.current = true;
    } else if (wasAnnouncedPageShown.current) {
      // The announced page was shown and has been left, so a later return to it isn't announced.
      wasAnnouncedPageShown.current = false;
      setAnnouncement(null);
    }
  }, [isAnnouncedPageShown]);

  const goToPage = useStableCallback((index: number, source: 'user' | 'rotation') => {
    const targetPage = getTargetPage(index, pagesCount, loop);
    if (targetPage === null || targetPage === activePage) {
      return;
    }
    const nextActiveItemId = pages[targetPage][0].id;
    wasAnnouncedPageShown.current = false;
    setAnnouncement(source === 'user' ? { itemId: nextActiveItemId, itemsPerPage: itemsPerPageCount } : null);
    setActiveItemId(nextActiveItemId);
    fireNonCancelableEvent(onChange, { activeItemId: nextActiveItemId });
  });

  // Pressing pause, or moving keyboard focus into the carousel, stops rotation until the user presses play.
  const [isPlaying, setIsPlaying] = useState(true);
  // Rotation pauses while the pointer is over the carousel and continues when it leaves.
  const [isHovered, setIsHovered] = useState(false);
  // Rotation also pauses while the browser tab is in the background and continues when the user returns.
  const isPageHidden = usePageHidden();
  // Without loop, rotation stops on the last page.
  const hasNextPage = loop || activePage < pagesCount - 1;
  const isRotating = autoRotate && pagesCount > 1 && isPlaying && !isHovered && !isPageHidden && hasNextPage;
  // Without loop, rotation ends on the last page, so the button offers to play again from the first page.
  const showsPause = isPlaying && hasNextPage;

  const onPlayPauseClick = () => {
    if (showsPause) {
      setIsPlaying(false);
      return;
    }
    if (!hasNextPage) {
      // Starting again is not announced as a page change; the button label already tells what happened.
      goToPage(0, 'rotation');
    }
    setIsPlaying(true);
  };

  // Rotation stops when keyboard focus moves into the carousel from outside, so content doesn't change under a
  // keyboard or screen reader user. Moving focus inside it, for example after pressing play, doesn't stop it.
  const onFocus = (event: React.FocusEvent<HTMLDivElement>) => {
    const isEntering = !event.currentTarget.contains(event.relatedTarget as Node | null);
    if (autoRotate && isEntering && isKeyboardInteraction(event.currentTarget)) {
      setIsPlaying(false);
    }
  };

  useEffect(() => {
    if (!isRotating) {
      return;
    }
    const timeout = setTimeout(() => goToPage(activePage + 1, 'rotation'), interval);
    return () => clearTimeout(timeout);
  }, [isRotating, activePage, interval, goToPage]);

  // Items that aren't shown stay in the DOM for the transition, so `inert` keeps their content out of
  // the tab order and the accessibility tree. It is set imperatively because React versions before 19
  // don't support it as a prop.
  useEffect(() => {
    slotRefs.current.forEach((slot, index) => {
      if (slot) {
        slot.toggleAttribute('inert', Math.floor(index / itemsPerPageCount) !== activePage);
      }
    });
  });

  const previousButtonLabel = i18n('i18nStrings.previousButtonAriaLabel', i18nStrings?.previousButtonAriaLabel);
  const nextButtonLabel = i18n('i18nStrings.nextButtonAriaLabel', i18nStrings?.nextButtonAriaLabel);
  const pauseButtonLabel = i18n('i18nStrings.pauseButtonAriaLabel', i18nStrings?.pauseButtonAriaLabel);
  const playButtonLabel = i18n('i18nStrings.playButtonAriaLabel', i18nStrings?.playButtonAriaLabel);
  const indicatorsLabel = i18n('i18nStrings.pageIndicatorsAriaLabel', i18nStrings?.pageIndicatorsAriaLabel);
  const carouselRoleDescription = i18n(
    'i18nStrings.carouselAriaRoleDescription',
    i18nStrings?.carouselAriaRoleDescription
  );
  const itemRoleDescription = i18n('i18nStrings.itemAriaRoleDescription', i18nStrings?.itemAriaRoleDescription);
  const getIndicatorLabel = i18n(
    'i18nStrings.pageIndicatorAriaLabel',
    i18nStrings?.pageIndicatorAriaLabel,
    format => pageNumber => format({ pageNumber })
  );
  const getPagesNumberText = i18n(
    'i18nStrings.pagesNumberText',
    i18nStrings?.pagesNumberText,
    format =>
      ({ currentPage, pagesCount }) =>
        format({ currentPage, pagesCount })
  );

  // Arrow keys, Home and End move between indicators and wrap around, as in a tab list, whatever `loop` is.
  const onIndicatorKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const navigate = (index: number) => {
      event.preventDefault();
      const targetPage = getTargetPage(index, pagesCount, true);
      if (targetPage !== null) {
        goToPage(targetPage, 'user');
        indicatorRefs.current[targetPage]?.focus();
      }
    };
    handleKey(event, {
      onInlineStart: () => navigate(activePage - 1),
      onInlineEnd: () => navigate(activePage + 1),
      onHome: () => navigate(0),
      onEnd: () => navigate(pagesCount - 1),
    });
  };

  // `header` names the carousel unless `ariaLabel` or `ariaLabelledby` is set.
  const labelledBy = ariaLabelledby ?? (!ariaLabel && header ? headerId : undefined);
  const hasLabel = !!(ariaLabel || labelledBy);
  const indicatorVariant = pageIndicatorVariant === 'dots' && pagesCount <= MAX_DOTS ? 'dots' : 'numbers';
  const hasIndicators = pagesCount > 1;
  // Dots are a tab list (one Tab stop, arrow keys) and pages are its tab panels, as in the WAI-ARIA carousel pattern.
  const isTabbed = hasIndicators && indicatorVariant === 'dots';
  const isPreviousDisabled = getTargetPage(activePage - 1, pagesCount, loop) === null || pagesCount <= 1;
  const isNextDisabled = getTargetPage(activePage + 1, pagesCount, loop) === null || pagesCount <= 1;
  const getTabId = (index: number) => `${idNamespace}-tab-${index}`;
  const panelId = `${idNamespace}-panel`;

  const firstIndex = activePage * itemsPerPageCount + 1;
  const lastIndex = firstIndex + (pages[activePage]?.length ?? 1) - 1;

  return (
    <div
      {...baseProps}
      ref={mergedRef}
      className={clsx(baseProps.className, styles.root, testStyles.root, fitHeight && styles['fit-height'])}
      role={hasLabel ? 'region' : 'group'}
      aria-roledescription={carouselRoleDescription}
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={onFocus}
    >
      {header && (
        <div id={headerId} className={clsx(styles.header, testStyles.header)}>
          {header}
        </div>
      )}

      {/* The controls come before the items in the DOM, so the play/pause button is the first Tab stop.
          `controlsPosition` only changes the grid layout. */}
      <div
        className={clsx(
          styles.body,
          styles[`controls-position-${controlsPosition}`],
          autoRotate && styles['has-play-pause']
        )}
      >
        {autoRotate && (
          <div className={styles['play-pause']}>
            <InternalButton
              className={testStyles['play-pause-button']}
              variant="icon"
              iconName={showsPause ? 'pause' : 'play'}
              ariaLabel={showsPause ? pauseButtonLabel : playButtonLabel}
              onClick={onPlayPauseClick}
            />
          </div>
        )}

        <div className={styles.previous}>
          <InternalButton
            className={testStyles['previous-button']}
            variant="icon"
            iconName="angle-left"
            ariaLabel={previousButtonLabel}
            disabled={isPreviousDisabled}
            // Stays focusable when disabled, so focus doesn't move when the user reaches the first page.
            __focusable={true}
            onClick={() => goToPage(activePage - 1, 'user')}
          />
        </div>

        {hasIndicators &&
          (isTabbed ? (
            <div role="tablist" aria-label={indicatorsLabel} className={styles.indicators}>
              {pages.map((pageItems, index) => {
                const isActive = index === activePage;
                return (
                  <button
                    key={index}
                    ref={element => {
                      indicatorRefs.current[index] = element;
                    }}
                    type="button"
                    role="tab"
                    id={getTabId(index)}
                    aria-controls={panelId}
                    aria-selected={isActive}
                    className={clsx(
                      styles.indicator,
                      testStyles.indicator,
                      isActive && styles['indicator-active'],
                      isActive && isRotating && styles['indicator-rotating'],
                      isActive && testStyles['indicator-active']
                    )}
                    aria-label={getIndicatorLabel?.(index + 1)}
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => goToPage(index, 'user')}
                    onKeyDown={onIndicatorKeyDown}
                  >
                    <span className={styles['indicator-dot']}>
                      {isActive && isRotating && (
                        <span
                          key={activePage}
                          className={styles['indicator-progress']}
                          style={{ animationDuration: `${interval}ms` }}
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className={clsx(styles.indicators, styles['pages-number'], testStyles['pages-number'])}>
              {getPagesNumberText?.({ currentPage: activePage + 1, pagesCount })}
            </div>
          ))}

        <div className={styles.next}>
          <InternalButton
            className={testStyles['next-button']}
            variant="icon"
            iconName="angle-right"
            ariaLabel={nextButtonLabel}
            disabled={isNextDisabled}
            // Stays focusable when disabled, so focus doesn't move when the user reaches the last page.
            __focusable={true}
            onClick={() => goToPage(activePage + 1, 'user')}
          />
        </div>

        {/* Items are direct children of the track for every `itemsPerPage`, so React keeps their state and focus
            when the number of items per page changes. With dots, the viewport is the tab panel of the current tab. */}
        <div
          className={clsx(styles.viewport, fitHeight && styles['fit-height'])}
          {...(isTabbed ? { role: 'tabpanel', id: panelId, 'aria-labelledby': getTabId(activePage), tabIndex: 0 } : {})}
        >
          <div className={clsx(styles.slider, fitHeight && styles['fit-height'])}>
            <div
              className={clsx(styles.track, fitHeight && styles['fit-height'])}
              style={{ marginInlineStart: `${-activePage * 100}%` }}
            >
              {items.map((item, itemIndex) => {
                const isActive = Math.floor(itemIndex / itemsPerPageCount) === activePage;
                return (
                  <div
                    key={item.id}
                    ref={element => {
                      slotRefs.current[itemIndex] = element;
                    }}
                    className={clsx(
                      styles['item-slot'],
                      fitHeight && styles['fit-height'],
                      !isActive && styles['item-slot-inactive']
                    )}
                    style={{ flexBasis: `${100 / itemsPerPageCount}%` }}
                  >
                    <div
                      role="group"
                      aria-roledescription={itemRoleDescription}
                      aria-label={item.label}
                      data-testid={item.id}
                      className={clsx(styles.item, testStyles.item, isActive && testStyles['item-active'])}
                    >
                      {item.content}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Page changes by the user are announced, for example "Item 3, 3 of 5". Rotation is silent. */}
      <InternalLiveRegion hidden={true} tagName="span">
        {isAnnouncedPageShown && pagesCount > 0
          ? renderAriaLive
            ? renderAriaLive({ firstIndex, lastIndex, totalItemsCount: items.length })
            : [
                ...(pages[activePage] ?? []).map(item => item.label),
                getPagesNumberText?.({ currentPage: activePage + 1, pagesCount }),
              ]
                .filter(Boolean)
                .join(', ')
          : ''}
      </InternalLiveRegion>
    </div>
  );
}

function usePageHidden() {
  const [isHidden, setIsHidden] = useState(() => typeof document !== 'undefined' && document.hidden);
  useEffect(() => {
    const onChange = () => setIsHidden(document.hidden);
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return isHidden;
}
