// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { InternalDrawer } from '../interfaces';

/**
 * Drawer triggers can be rendered by an app layout that uses a different React version, which cannot render
 * elements created by this one. For each `iconSvg` element, this renders it into a DOM node that is handed over
 * to the other layout, so that it can copy the result.
 */
export function useTriggerIconContainers(drawers: ReadonlyArray<InternalDrawer>) {
  const containers = useRef(new Map<string, HTMLElement>());
  const [isMounted, setIsMounted] = useState(false);

  const drawersWithCustomSvgIcon =
    typeof document === 'undefined'
      ? [] // There is no other layout to hand the icons over to on the server.
      : drawers.filter(
          drawer =>
            // Runtime drawers already provide `iconSvgMarkup`
            React.isValidElement(drawer.trigger?.iconSvg) && !drawer.trigger?.iconSvgMarkup
        );
  const hasCustomSvgIcon = drawersWithCustomSvgIcon.length > 0;

  // Portals are not supported during hydration, so they are rendered after mounting
  useEffect(() => {
    if (hasCustomSvgIcon) {
      setIsMounted(true);
    }
  }, [hasCustomSvgIcon]);

  for (const id of containers.current.keys()) {
    if (!drawersWithCustomSvgIcon.some(drawer => drawer.id === id)) {
      containers.current.delete(id);
    }
  }
  for (const { id } of drawersWithCustomSvgIcon) {
    if (!containers.current.has(id)) {
      containers.current.set(id, document.createElement('span'));
    }
  }

  return {
    drawers: drawers.map(drawer =>
      containers.current.has(drawer.id)
        ? { ...drawer, trigger: { ...drawer.trigger, iconSvgContainer: containers.current.get(drawer.id) } }
        : drawer
    ),
    portals: isMounted
      ? drawersWithCustomSvgIcon.map(drawer =>
          createPortal(drawer.trigger!.iconSvg, containers.current.get(drawer.id)!, drawer.id)
        )
      : [],
  };
}
