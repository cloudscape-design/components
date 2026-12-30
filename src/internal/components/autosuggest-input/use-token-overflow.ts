// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import { useLayoutEffect, useState } from 'react';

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

interface UseTokenOverflowResult {
  // How many trailing tokens fit fully next to the input; the rest collapse into the overflow trigger.
  visibleCount: number;
  // The field width at which all tokens fit. Reserving it keeps a shrink-to-fit field from staying collapsed.
  reservedFieldWidth: number | null;
}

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
}: UseTokenOverflowOptions): UseTokenOverflowResult {
  const [visibleCount, setVisibleCount] = useState(tokenCount);
  const [reservedFieldWidth, setReservedFieldWidth] = useState<number | null>(null);

  useLayoutEffect(() => {
    const tokens = tokensRef.current;
    const input = inputRef.current;
    const measure = measureRef.current;
    if (measure) {
      measure.inert = true;
    }
    if (!enabled || !tokens || !input || !measure || !fieldWidth) {
      setVisibleCount(tokenCount);
      setReservedFieldWidth(null);
      return;
    }

    // The tokens and the input share the available space, whatever the tokens currently take.
    const availableWidth = tokens.offsetWidth + input.offsetWidth;
    const gap = parseFloat(getComputedStyle(tokens).columnGap) || 0;
    const inputPreferredWidth = parseFloat(getComputedStyle(input).flexBasis) || 0;
    const triggerWidth = measureTriggerRef.current?.offsetWidth ?? 0;
    const tokenWidths = Array.from(measure.querySelectorAll<HTMLElement>(`.${styles['measurement-token']}`)).map(
      el => el.offsetWidth
    );

    const budget = availableWidth - inputPreferredWidth;
    const totalWidth = tokenWidths.reduce((sum, width) => sum + width + gap, -gap);
    setVisibleCount(
      totalWidth <= budget ? tokenWidths.length : countFittingFromEnd(tokenWidths, budget - triggerWidth - gap, gap)
    );
    // Space in the field that neither the tokens nor the input take (borders, padding).
    const fixedWidth = Math.max(0, fieldWidth - availableWidth);
    setReservedFieldWidth(
      tokenWidths.length > 0 ? getFieldWidthForTokens(totalWidth + fixedWidth, inputPreferredWidth) : null
    );
  }, [enabled, tokenCount, tokenContentKey, fieldWidth, layoutKey, measureRef, measureTriggerRef, tokensRef, inputRef]);

  return { visibleCount: Math.min(visibleCount, tokenCount), reservedFieldWidth };
}

// Returns the smallest field width whose remaining space, after the input preferred width, can hold the tokens.
function getFieldWidthForTokens(tokensAndFixedWidth: number, inputPreferredWidth: number) {
  // The offset widths used by the budget are rounded, so leave one pixel of slack.
  return Math.ceil(tokensAndFixedWidth + inputPreferredWidth) + 1;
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
