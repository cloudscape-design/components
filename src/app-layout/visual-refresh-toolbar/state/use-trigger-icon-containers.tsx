// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useRef } from 'react';
import { createPortal } from 'react-dom';

import { InternalDrawer } from '../interfaces';

/**
 * Drawer triggers can be rendered by an app layout that uses a different React version, which cannot render
 * elements created by this one. For each `iconSvg` element, this renders it into a DOM node that is handed over
 * to the other layout, so that it can copy the result.
 */
export function useTriggerIconContainers(drawers: ReadonlyArray<InternalDrawer>) {
  const containers = useRef(new Map<string, HTMLElement>());

  // Runtime drawers already provide `iconSvgMarkup`
  const drawersWithCustomSvgIcon = drawers.filter(
    drawer => React.isValidElement(drawer.trigger?.iconSvg) && !drawer.trigger?.iconSvgMarkup
  );

  for (const id of containers.current.keys()) {
    if (!drawersWithCustomSvgIcon.some(drawer => drawer.id === id)) {
      containers.current.delete(id);
    }
  }

  const portals = drawersWithCustomSvgIcon.map(drawer => {
    if (!containers.current.has(drawer.id)) {
      containers.current.set(drawer.id, document.createElement('span'));
    }
    return createPortal(drawer.trigger!.iconSvg, containers.current.get(drawer.id)!, drawer.id);
  });

  return {
    drawers: drawers.map(drawer =>
      containers.current.has(drawer.id)
        ? { ...drawer, trigger: { ...drawer.trigger, iconSvgContainer: containers.current.get(drawer.id) } }
        : drawer
    ),
    portals,
  };
}
