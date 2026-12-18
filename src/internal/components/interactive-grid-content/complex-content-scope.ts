// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { createContext, RefObject, useContext } from 'react';

import { useSingleTabStopNavigation } from '@cloudscape-design/component-toolkit/internal';

/** Set by InteractiveGridContent for everything rendered inside it. */
export const ComplexContentScope = createContext(false);

/**
 * Connects an element that uses arrow keys itself, such as an input, with an InteractiveGridContent.
 * Inside one the element is muted while the content is inactive. Anywhere else the hook does nothing: the element
 * is not registered with any container and its tab index is left alone.
 */
export function useComplexContentElement(focusable: RefObject<HTMLElement>, options?: { tabIndex?: number }) {
  const insideComplexContent = useContext(ComplexContentScope);
  const { tabIndex } = useSingleTabStopNavigation(insideComplexContent ? focusable : null, options);
  return { tabIndex: insideComplexContent ? tabIndex : options?.tabIndex };
}
