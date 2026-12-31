// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

interface SelectableOption {
  value?: string;
  disabled?: boolean;
  options?: ReadonlyArray<SelectableOption>;
}

function selectableOptions<T extends SelectableOption>(options: ReadonlyArray<T>): T[] {
  const result: T[] = [];
  for (const option of options) {
    if (option.options) {
      if (!option.disabled) {
        result.push(...(option.options as ReadonlyArray<T>).filter(child => !child.disabled));
      }
    } else if (!option.disabled) {
      result.push(option);
    }
  }
  return result;
}

export function findOption<T extends SelectableOption>(
  options: ReadonlyArray<T> | undefined,
  value: unknown
): T | null {
  if (typeof value !== 'string') {
    return null;
  }
  return selectableOptions(options ?? []).find(option => option.value === value) ?? null;
}

export function optionValue(option: unknown): unknown {
  return typeof option === 'object' && option !== null ? (option as { value?: unknown }).value : undefined;
}
