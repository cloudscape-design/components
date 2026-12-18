// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useRef } from 'react';

import handleKey, { isEventLike } from '../../utils/handle-key';

/**
 * Arrow-key navigation between the elements of a grid of rows with different lengths.
 *
 * Every element registers itself by its row and column. The arrow keys move the focus to the neighbor
 * element without wrapping, Home and End move to the first and last element of the row,
 * and Ctrl+Home and Ctrl+End to the first and last element of the grid.
 * When the target row is shorter, the focus goes to its last element.
 */
export function useGridKeyboardNavigation() {
  // The elements by row and column, in display order.
  const elements = useRef<Array<Array<HTMLElement | null>>>([]);

  const registerElement = (row: number, column: number, element: HTMLElement | null) => {
    elements.current[row] = elements.current[row] ?? [];
    elements.current[row][column] = element;
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const rows = elements.current
      .map(row => row.filter((element): element is HTMLElement => element !== null))
      .filter(row => row.length > 0)
      .flatMap(splitIntoLines);
    const rowIndex = rows.findIndex(row => row.includes(event.target as HTMLElement));

    if (rowIndex !== -1 && isEventLike(event)) {
      const columnIndex = rows[rowIndex].indexOf(event.target as HTMLElement);

      const moveTo = (row: number, column: number) => {
        event.preventDefault();
        const targetRow = rows[Math.min(Math.max(row, 0), rows.length - 1)];
        targetRow[Math.min(Math.max(column, 0), targetRow.length - 1)].focus();
      };

      handleKey(event, {
        onInlineStart: () => moveTo(rowIndex, columnIndex - 1),
        onInlineEnd: () => moveTo(rowIndex, columnIndex + 1),
        onBlockStart: () => moveTo(rowIndex - 1, columnIndex),
        onBlockEnd: () => moveTo(rowIndex + 1, columnIndex),
        onHome: () => (event.ctrlKey ? moveTo(0, 0) : moveTo(rowIndex, 0)),
        onEnd: () => (event.ctrlKey ? moveTo(rows.length - 1, Infinity) : moveTo(rowIndex, Infinity)),
      });
    }
  };

  return { registerElement, onKeyDown };
}

// Splits the elements of a row, in display order, into the lines they are rendered in.
function splitIntoLines(row: HTMLElement[]): HTMLElement[][] {
  const lines: HTMLElement[][] = [];
  let lineTop: number | null = null;

  for (const element of row) {
    const top = element.getBoundingClientRect().top;
    if (lineTop === null || Math.abs(top - lineTop) >= 1) {
      lines.push([]);
      lineTop = top;
    }
    lines[lines.length - 1].push(element);
  }

  return lines;
}
