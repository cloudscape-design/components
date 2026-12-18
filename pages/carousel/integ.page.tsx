// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

import { Box, Container, Link } from '~components';
import Carousel from '~components/carousel';
import I18nProvider from '~components/i18n';
import messages from '~components/i18n/messages/all.en';

import ScreenshotArea from '../utils/screenshot-area';

const items = [1, 2, 3].map(index => ({
  id: `item-${index}`,
  label: `Item ${index}`,
  content: (
    <Container>
      <Box>
        <Link href={`#item-${index}`}>Link {index}</Link>
      </Box>
    </Container>
  ),
}));

export default function CarouselIntegPage() {
  return (
    <I18nProvider messages={[messages]} locale="en">
      <ScreenshotArea>
        <h1>Carousel integration tests</h1>
        <button id="focus-before">Focus before</button>
        <Carousel ariaLabel="Featured" items={items} autoRotate={true} />
      </ScreenshotArea>
    </I18nProvider>
  );
}
