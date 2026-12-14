// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import { useLayoutEffect, useState } from 'react';

import { useResizeObserver } from '@cloudscape-design/component-toolkit/internal';

import styles from './styles.css.js';

interface UseTokenOverflowOptions {
  enabled: boolean;
  tokenCount: number;
  tokenContentKey: string;
  measureRef: React.RefObject<HTMLElement>;
  measureTriggerRef: React.RefObject<HTMLElement>;
  tokensRef: React.RefObject<HTMLElement>;
  inputRef: React.RefObject<HTMLElement>;
  fieldWidth: number | null;
  layoutKey: string;
}

/**
 * Returns how many trailing tokens fit fully next to the input; the rest collapse into the overflow trigger.
 */
export function useTokenOverflow({
  enabled,
  tokenCount,
  tokenContentKey,
  measureRef,
  measureTriggerRef,
  tokensRef,
  inputRef,
  fieldWidth,
  layoutKey,
}: UseTokenOverflowOptions): number {
  const [visibleCount, setVisibleCount] = useState(tokenCount);

  // The token widths depend on the font, which can arrive after the first measurement, and on the size of the
  // measurement copy. Both trigger a new measurement.
  const [measureWidth, setMeasureWidth] = useState(0);
  useResizeObserver(
    () => measureRef.current,
    entry => setMeasureWidth(entry.borderBoxWidth)
  );
  const [fontsKey, setFontsKey] = useState(0);
  useLayoutEffect(() => {
    // `document.fonts` is not available in every environment.
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    if (!enabled || !fonts) {
      return;
    }
    let active = true;
    const remeasure = () => active && setFontsKey(key => key + 1);
    fonts.addEventListener?.('loadingdone', remeasure);
    // Fonts that finished loading before the listener was attached.
    fonts.ready?.then(remeasure);
    return () => {
      active = false;
      fonts.removeEventListener?.('loadingdone', remeasure);
    };
  }, [enabled]);

  useLayoutEffect(() => {
    const tokens = tokensRef.current;
    const input = inputRef.current;
    const measure = measureRef.current;
    if (measure) {
      measure.inert = true;
    }
    if (!enabled || !tokens || !input || !measure || !fieldWidth) {
      setVisibleCount(tokenCount);
      return;
    }

    // The tokens and the input share the available space, whatever the tokens currently take.
    const availableWidth = tokens.offsetWidth + input.offsetWidth;
    const gap = parseFloat(getComputedStyle(tokens).columnGap) || 0;
    const inputMinWidth = resolveLength(getComputedStyle(input).minInlineSize, fieldWidth);
    const triggerWidth = measureTriggerRef.current?.offsetWidth ?? 0;
    const tokenWidths = Array.from(measure.querySelectorAll<HTMLElement>(`.${styles['measurement-token']}`)).map(
      el => el.offsetWidth
    );

    const budget = availableWidth - inputMinWidth;
    const totalWidth = tokenWidths.reduce((sum, width) => sum + width + gap, -gap);
    setVisibleCount(
      totalWidth <= budget ? tokenWidths.length : countFittingFromEnd(tokenWidths, budget - triggerWidth - gap, gap)
    );
  }, [
    enabled,
    tokenCount,
    tokenContentKey,
    fieldWidth,
    layoutKey,
    measureWidth,
    fontsKey,
    measureRef,
    measureTriggerRef,
    tokensRef,
    inputRef,
  ]);

  return Math.min(visibleCount, tokenCount);
}

function countFittingFromEnd(widths: number[], budget: number, gap: number) {
  let used = -gap;
  let count = 0;
  for (let i = widths.length - 1; i >= 0 && used + gap + widths[i] <= budget; i--) {
    used += gap + widths[i];
    count++;
  }
  return count;
}

function resolveLength(value: string, base: number) {
  const number = parseFloat(value);
  if (isNaN(number)) {
    return 0;
  }
  return value.trim().endsWith('%') ? (base * number) / 100 : number;
}
