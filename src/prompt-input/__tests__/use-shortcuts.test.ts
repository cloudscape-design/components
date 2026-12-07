// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

// Mock styles.css.js since it's a build artifact not available in unit tests
jest.mock('../styles.css.js', () => ({}), { virtual: true });

import { renderHook } from '../../__tests__/render-hook';
import { PromptInputProps } from '../interfaces';
import { ShortcutsState, useShortcutsEffects } from '../tokens/use-shortcuts';

function renderShortcutsEffects(caretInTrigger: string | null, tokens?: readonly PromptInputProps.InputToken[]) {
  const setCaretInTrigger = jest.fn();
  const editableElementRef = { current: document.createElement('div') };
  const caretController = { current: null };
  // Match useShortcutsState, which returns a new object on every render.
  const createState = (): ShortcutsState => ({
    caretInTrigger,
    setCaretInTrigger,
    triggerElementsRef: { current: new Map() },
    cancelledTriggerIds: { current: new Set() },
    menuJustClosed: { current: null },
    lastEmittedTokensRef: { current: undefined },
    markTokensAsSent: () => {},
  });
  const { rerender } = renderHook(() =>
    useShortcutsEffects({
      tokens,
      editableElementRef,
      state: createState(),
      activeTriggerToken: null,
      caretController,
    })
  );
  return { setCaretInTrigger, rerender: () => rerender(undefined) };
}

describe('useShortcutsEffects without trigger tokens', () => {
  test('does not set state on rerender when the caret is not in a trigger', () => {
    const { setCaretInTrigger, rerender } = renderShortcutsEffects(null);

    rerender();

    expect(setCaretInTrigger).not.toHaveBeenCalled();
  });

  test('clears stale trigger state when no trigger tokens remain', () => {
    const { setCaretInTrigger } = renderShortcutsEffects('trigger-1', [{ type: 'text', value: 'hello' }]);

    expect(setCaretInTrigger).toHaveBeenCalledTimes(1);
    expect(setCaretInTrigger).toHaveBeenCalledWith(null);
  });
});
