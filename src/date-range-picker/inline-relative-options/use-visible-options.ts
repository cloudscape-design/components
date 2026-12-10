// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { useLayoutEffect, useRef, useState } from 'react';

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
 * Decides which options fit by comparing the available width (measured by a hidden sensor) with the width required by each
 * group of options (hidden ghost with all the options and the trigger). Measuring them independently avoids
 * the feedback loop where hiding options would shrink the measured width and never show them again.
 *
 * `ghostWidth` is the width of the ghost, which changes together with the options, the value or the locale.
 */
export function useVisibleOptions({
  priorities,
  selectedIndex,
  collapsibleTrigger,
  availableWidth,
  ghostWidth,
}: {
  priorities: ReadonlyArray<number>;
  selectedIndex: number;
  collapsibleTrigger: boolean;
  availableWidth: null | number;
  ghostWidth: null | number;
}) {
  const ghostElementRef = useRef<HTMLDivElement>(null);
  const [measurements, setMeasurements] = useState<null | InlineOptionsMeasurements>(null);
  useLayoutEffect(() => {
    const next = ghostElementRef.current ? measureGhost(ghostElementRef.current) : null;
    setMeasurements(previous => (isSameMeasurements(previous, next) ? previous : next));
  }, [ghostWidth]);
  return {
    ...getVisibleOptions({ priorities, selectedIndex, measurements, availableWidth, collapsibleTrigger }),
    // To be set on the ghost, besides the ref of the width of the ghost.
    ghostElementRef,
  };
}
