// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import { useContainerQuery } from '@cloudscape-design/component-toolkit';
import { useMergeRefs } from '@cloudscape-design/component-toolkit/internal';

import { getVisibleOptions, InlineOptionsMeasurements } from './utils';

export const MEASURE_ATTRIBUTE = 'data-awsui-inline-options-measure';

function measureGhost(ghost: HTMLElement): null | InlineOptionsMeasurements {
  const container = ghost.querySelector(`[${MEASURE_ATTRIBUTE}="container"]`);
  const box = ghost.querySelector(`[${MEASURE_ATTRIBUTE}="box"]`);
  const trigger = ghost.querySelector(`[${MEASURE_ATTRIBUTE}="trigger"]`);
  if (!container || !box || !trigger) {
    return null;
  }
  // Each option carries the gap after it, so the width of any subset of the options is the sum of their widths.
  const gap = parseFloat(getComputedStyle(box).columnGap) || 0;
  const optionWidths = Array.from(box.children).map(option => option.getBoundingClientRect().width + gap);
  const triggerWidth = trigger.getBoundingClientRect().width;
  return {
    optionWidths,
    extraWidth:
      container.getBoundingClientRect().width - optionWidths.reduce((sum, width) => sum + width, 0) - triggerWidth,
    triggerWidth,
  };
}

function isSameMeasurements(a: null | InlineOptionsMeasurements, b: null | InlineOptionsMeasurements) {
  return (
    a === b ||
    (!!a &&
      !!b &&
      a.extraWidth === b.extraWidth &&
      a.triggerWidth === b.triggerWidth &&
      a.optionWidths.length === b.optionWidths.length &&
      a.optionWidths.every((width, index) => width === b.optionWidths[index]))
  );
}

/**
 * Decides which options fit by comparing the available width (hidden sensor) with the width required by each
 * group of options (hidden ghost with all the options and the trigger). Measuring them independently avoids
 * the feedback loop where hiding options would shrink the measured width and never show them again.
 */
export function useVisibleOptions(
  priorities: ReadonlyArray<number>,
  selectedIndex: number,
  collapsibleTrigger: boolean
) {
  const [availableWidth, sensorRef] = useContainerQuery<number>(entry => entry.contentBoxWidth);
  const [ghostWidth, ghostSizeRef] = useContainerQuery<number>(entry => entry.contentBoxWidth);
  const ghostElementRef = useRef<HTMLDivElement>(null);
  const [measurements, setMeasurements] = useState<null | InlineOptionsMeasurements>(null);

  // Mark the ghost subtree `inert` so its duplicated content adds no tab stops and is hidden from assistive tech.
  // A ref callback rather than an effect, since `inert` isn't rendered by React < 19.
  const ghostInertRef = useCallback((node: HTMLDivElement | null) => {
    if (node) {
      node.setAttribute('inert', '');
    }
  }, []);

  // The ghost changes its width together with the options, the value or the locale.
  useLayoutEffect(() => {
    const next = ghostElementRef.current ? measureGhost(ghostElementRef.current) : null;
    setMeasurements(previous => (isSameMeasurements(previous, next) ? previous : next));
  }, [ghostWidth]);

  return {
    ...getVisibleOptions({ priorities, selectedIndex, measurements, availableWidth, collapsibleTrigger }),
    sensorRef,
    ghostRef: useMergeRefs(ghostElementRef, ghostSizeRef, ghostInertRef),
  };
}
