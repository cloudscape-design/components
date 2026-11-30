// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useRef, useState } from 'react';

import {
  SingleTabStopNavigationProvider,
  SingleTabStopNavigationReset,
  useSingleTabStopNavigation,
  useUniqueId,
} from '@cloudscape-design/component-toolkit/internal';

import { getAllFocusables } from '../focus-lock/utils';
import { ComplexContentScope } from './complex-content-scope';

import styles from './styles.css.js';

export interface InteractiveGridContentProps {
  /** Names the stop in the container. */
  ariaLabel?: string;
  /** Describes how to interact with the content. Announced with the stop. */
  hint?: string;
  children?: React.ReactNode;
}

const getNoFocusTarget = () => null;

export default function InteractiveGridContent({ ariaLabel, hint, children }: InteractiveGridContentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { navigationActive, tabIndex } = useSingleTabStopNavigation(containerRef);
  const [active, setActive] = useState(false);
  const activeRef = useRef(false);
  const hintId = useUniqueId('interactive-grid-content-hint');

  const setActiveState = (value: boolean) => {
    activeRef.current = value;
    setActive(value);
  };

  if (!navigationActive) {
    return <>{children}</>;
  }

  return (
    <div
      ref={containerRef}
      role="group"
      aria-label={ariaLabel}
      aria-describedby={hint ? hintId : undefined}
      tabIndex={tabIndex}
      className={styles.root}
      onKeyDown={event => {
        if (
          !activeRef.current &&
          event.target === containerRef.current &&
          (event.key === 'Enter' || event.key === 'F2')
        ) {
          event.preventDefault();
          setActiveState(true);
          getAllFocusables(containerRef.current!)[0]?.focus();
        } else if (activeRef.current && (event.key === 'F2' || (event.key === 'Escape' && !event.defaultPrevented))) {
          event.preventDefault();
          setActiveState(false);
          containerRef.current?.focus();
        }
      }}
      onFocus={event => {
        // Muted content can only receive focus from a pointer, which counts as entering the group.
        if (!activeRef.current && event.target !== containerRef.current) {
          setActiveState(true);
        }
      }}
      onBlur={event => {
        if (activeRef.current && !containerRef.current?.contains(event.relatedTarget as Node | null)) {
          setActiveState(false);
        }
      }}
    >
      {hint && (
        <span id={hintId} className={styles.hint}>
          {hint}
        </span>
      )}
      <SingleTabStopNavigationReset>
        <SingleTabStopNavigationProvider navigationActive={!active} getNextFocusTarget={getNoFocusTarget}>
          <ComplexContentScope.Provider value={true}>{children}</ComplexContentScope.Provider>
        </SingleTabStopNavigationProvider>
      </SingleTabStopNavigationReset>
    </div>
  );
}
