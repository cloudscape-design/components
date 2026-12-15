// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

import Box from '~components/box';
import Carousel, { CarouselProps } from '~components/carousel';
import Container from '~components/container';
import Header from '~components/header';
import I18nProvider from '~components/i18n';
import messages from '~components/i18n/messages/all.en';

import createPermutations from '../utils/permutations';
import PermutationsView from '../utils/permutations-view';
import ScreenshotArea from '../utils/screenshot-area';

function createItems(count: number): CarouselProps.Item[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `item-${index + 1}`,
    label: `Item ${index + 1}`,
    content: (
      <Container>
        <Box textAlign="center">Item {index + 1}</Box>
      </Container>
    ),
  }));
}

const permutations = createPermutations<CarouselProps>([
  {
    header: [<Header key="header">Carousel</Header>],
    items: [createItems(1), createItems(5)],
    itemsPerPage: [undefined, [{ items: 3 }]],
    controlsPosition: ['bottom', 'sides'],
    activeItemId: ['item-1', 'item-2'],
  },
  {
    ariaLabel: ['Carousel'],
    items: [createItems(5)],
    pageIndicatorVariant: ['numbers'],
    loop: [true, false],
    activeItemId: ['item-1', 'item-5'],
  },
  {
    ariaLabel: ['Carousel'],
    items: [createItems(8)],
    activeItemId: ['item-1', 'item-8'],
  },
  {
    ariaLabel: ['Carousel'],
    items: [createItems(3)],
    autoRotate: [true],
    controlsPosition: ['bottom', 'sides'],
  },
]);

export default function CarouselPermutations() {
  return (
    <I18nProvider messages={[messages]} locale="en">
      <h1>Carousel permutations</h1>
      <ScreenshotArea disableAnimations={true}>
        <PermutationsView permutations={permutations} render={permutation => <Carousel {...permutation} />} />
      </ScreenshotArea>
    </I18nProvider>
  );
}
