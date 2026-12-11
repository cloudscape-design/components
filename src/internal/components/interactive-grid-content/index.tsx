// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useRef, useState } from 'react';

import {
  SingleTabStopNavigationProvider,
  SingleTabStopNavigationReset,
  useSingleTabStopNavigation,
} from '@cloudscape-design/component-toolkit/internal';

import InternalLiveRegion from '../../../live-region/internal';
import { isKeyboardInteraction } from '../../utils/focus-visible';
import { getAllFocusables } from '../focus-lock/utils';
import TabTrap from '../tab-trap';
import Tooltip from '../tooltip';
import { ComplexContentScope } from './complex-content-scope';

import styles from './styles.css.js';

export interface InteractiveGridContentProps {
  /** Names the stop in the container. */
  ariaLabel?: string;
  /** Tells keyboard users how to interact with the content. Shown and announced when the stop gets keyboard focus. */
  hint?: string;
  children?: React.ReactNode;
}

const getNoFocusTarget = () => null;

export default function InteractiveGridContent({ ariaLabel, hint, children }: InteractiveGridContentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const { navigationActive, tabIndex } = useSingleTabStopNavigation(containerRef);
  const [active, setActive] = useState(false);
  const activeRef = useRef(false);
  const [showHint, setShowHint] = useState(false);

  const setActiveState = (value: boolean) => {
    activeRef.current = value;
    setActive(value);
  };

  if (!navigationActive) {
    return <>{children}</>;
  }

  const enter = () => {
    setActiveState(true);
    setShowHint(false);
    if (contentRef.current) {
      getAllFocusables(contentRef.current)[0]?.focus();
    }
  };

  const leave = () => {
    setActiveState(false);
    containerRef.current?.focus();
  };

  return (
    <div
      ref={containerRef}
      role="group"
      aria-label={ariaLabel}
      tabIndex={tabIndex}
      className={styles.root}
      onKeyDown={event => {
        if (
          !activeRef.current &&
          event.target === containerRef.current &&
          (event.key === 'Enter' || event.key === 'F2')
        ) {
          event.preventDefault();
          enter();
        } else if (activeRef.current && (event.key === 'F2' || (event.key === 'Escape' && !event.defaultPrevented))) {
          event.preventDefault();
          leave();
        }
      }}
      onFocus={event => {
        if (event.target === containerRef.current) {
          setShowHint(!!hint && isKeyboardInteraction(containerRef.current));
        } else if (!activeRef.current && contentRef.current?.contains(event.target)) {
          // Muted content can only receive focus from a pointer, which counts as entering the group.
          setActiveState(true);
          setShowHint(false);
        }
      }}
      onBlur={event => {
        const focusStaysInside = containerRef.current?.contains(event.relatedTarget as Node | null);
        if (event.target === containerRef.current) {
          setShowHint(false);
        }
        if (activeRef.current && !focusStaysInside) {
          setActiveState(false);
        }
      }}
    >
      <TabTrap disabled={!active} focusNextCallback={leave} />
      <div ref={contentRef} className={styles.content}>
        <SingleTabStopNavigationReset>
          <SingleTabStopNavigationProvider navigationActive={!active} getNextFocusTarget={getNoFocusTarget}>
            <ComplexContentScope.Provider value={true}>{children}</ComplexContentScope.Provider>
          </SingleTabStopNavigationProvider>
        </SingleTabStopNavigationReset>
      </div>
      <TabTrap disabled={!active} focusNextCallback={leave} />
      {showHint && (
        <>
          <Tooltip value={hint} trackRef={containerRef} position="top" onDismiss={() => setShowHint(false)} />
          <InternalLiveRegion hidden={true}>{hint}</InternalLiveRegion>
        </>
      )}
    </div>
  );
}
