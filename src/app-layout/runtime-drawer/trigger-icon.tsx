// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useLayoutEffect, useRef } from 'react';

export interface RuntimeTriggerIconMarkup {
  iconSvgMarkup?: string;
}

export interface TriggerIconContainer {
  // DOM node in which the layout that owns the drawer renders `iconSvg`
  iconSvgContainer?: HTMLElement;
}

export const convertRuntimeTriggerToReactNode = (runtimeTrigger?: string) => {
  if (!runtimeTrigger) {
    return undefined;
  }
  // eslint-disable-next-line react/no-danger
  return <span style={{ lineHeight: 0 }} dangerouslySetInnerHTML={{ __html: runtimeTrigger }} />;
};

// Renders its own <svg>, so that it stays a direct child of the icon and gets the icon styles
function ContainerSvg({ container }: { container: HTMLElement }) {
  const ref = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    const source = container.firstElementChild;
    const target = ref.current!;
    for (const { name } of Array.from(target.attributes)) {
      target.removeAttribute(name);
    }
    for (const { name, value } of Array.from(source?.attributes ?? [])) {
      target.setAttribute(name, value);
    }
    target.replaceChildren(...Array.from(source?.childNodes ?? []).map(node => node.cloneNode(true)));
  });

  return <svg ref={ref} />;
}

export function resolveTriggerIconSvg(
  trigger?: { iconSvg?: React.ReactNode } & RuntimeTriggerIconMarkup & TriggerIconContainer
) {
  if (trigger?.iconSvgMarkup) {
    return convertRuntimeTriggerToReactNode(trigger.iconSvgMarkup);
  }
  // An element created by another React version is not a valid element in this one and cannot be rendered
  if (trigger?.iconSvgContainer && !React.isValidElement(trigger.iconSvg)) {
    return <ContainerSvg container={trigger.iconSvgContainer} />;
  }
  return trigger?.iconSvg;
}
