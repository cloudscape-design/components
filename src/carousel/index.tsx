// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
'use client';
import React from 'react';

import useBaseComponent from '../internal/hooks/use-base-component';
import { applyDisplayName } from '../internal/utils/apply-display-name';
import { CarouselProps } from './interfaces';
import InternalCarousel from './internal';

export { CarouselProps };

export default function Carousel({
  controlsPosition = 'bottom',
  pageIndicatorVariant = 'dots',
  loop = true,
  autoRotate = false,
  ...props
}: CarouselProps) {
  const baseComponentProps = useBaseComponent('Carousel', {
    props: { controlsPosition, pageIndicatorVariant, loop, autoRotate, fitHeight: props.fitHeight },
    metadata: { itemsCount: props.items.length, hasHeader: !!props.header },
  });
  return (
    <InternalCarousel
      controlsPosition={controlsPosition}
      pageIndicatorVariant={pageIndicatorVariant}
      loop={loop}
      autoRotate={autoRotate}
      {...props}
      {...baseComponentProps}
    />
  );
}

applyDisplayName(Carousel, 'Carousel');
