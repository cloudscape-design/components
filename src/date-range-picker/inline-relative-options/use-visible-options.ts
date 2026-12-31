// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { useLayoutEffect, useRef, useState } from 'react';

import { getVisibleOptions, InlineOptionsMeasurements } from './utils';

function measureGhost(
  container: null | HTMLElement,
  trigger: null | HTMLElement,
  options: ReadonlyArray<null | HTMLElement>
): null | InlineOptionsMeasurements {
  if (!container || !trigger || options.some(option => !option)) {
    return null;
  }
  // Each option carries the gap after it, so the width of any subset of the options is the sum of their widths.
  const gap = parseFloat(getComputedStyle(container).columnGap) || 0;
  const optionWidths = options.map(option => option!.getBoundingClientRect().width + gap);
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
 * The available width comes from `useFitsInline`. The ghost is measured after every render: when its options, the value
 * or the locale change, and when `useFitsInline` observes a change of the ghost width (e.g. a font loads), which requires
 * the `ghostRef` of `useFitsInline` on the ghost.
 */
export function useVisibleOptions({
  priorities,
  selectedIndex,
  collapsibleTrigger,
  availableWidth,
}: {
  priorities: ReadonlyArray<number>;
  selectedIndex: number;
  collapsibleTrigger: boolean;
  availableWidth: null | number;
}) {
  const ghostContainerRef = useRef<HTMLDivElement>(null);
  const ghostTriggerRef = useRef<HTMLDivElement>(null);
  const ghostOptionRefs = useRef<Array<null | HTMLElement>>([]);
  const [measurements, setMeasurements] = useState<null | InlineOptionsMeasurements>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Needs to measure after every render; isSameMeasurements prevents a loop.
  useLayoutEffect(() => {
    const next = measureGhost(
      ghostContainerRef.current,
      ghostTriggerRef.current,
      ghostOptionRefs.current.slice(0, priorities.length)
    );
    setMeasurements(previous => (isSameMeasurements(previous, next) ? previous : next));
  });
  return {
    ...getVisibleOptions({ priorities, selectedIndex, measurements, availableWidth, collapsibleTrigger }),
    ghostContainerRef,
    ghostTriggerRef,
    ghostOptionRefs,
  };
}
