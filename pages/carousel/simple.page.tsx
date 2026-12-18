// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useContext } from 'react';

import { Box, Checkbox, Container, FormField, Header, Link, Select, SpaceBetween } from '~components';
import Carousel, { CarouselProps } from '~components/carousel';

import AppContext, { AppContextType } from '../app/app-context';
import { SimplePage } from '../app/templates';

type PageContext = React.Context<
  AppContextType<{
    itemsCount: string;
    responsive: boolean;
    controlsPosition: CarouselProps.ControlsPosition;
    pageIndicatorVariant: CarouselProps.PageIndicatorVariant;
    loop: boolean;
    autoRotate: boolean;
    fitHeight: boolean;
    wideContent: boolean;
  }>
>;

const countOptions = ['1', '5', '7', '8', '12', '25'].map(value => ({ value }));
const controlsPositionOptions = ['bottom', 'sides'].map(value => ({ value }));
const indicatorOptions = ['dots', 'numbers'].map(value => ({ value }));

const responsiveItemsPerPage = [{ items: 1 }, { minWidth: 600, items: 2 }, { minWidth: 900, items: 3 }];

export default function CarouselSimplePage() {
  const {
    urlParams: {
      itemsCount = '5',
      responsive = false,
      controlsPosition = 'bottom',
      pageIndicatorVariant = 'dots',
      loop = true,
      autoRotate = false,
      fitHeight = false,
      wideContent = false,
    },
    setUrlParams,
  } = useContext(AppContext as PageContext);

  const items = Array.from({ length: Number(itemsCount) }, (_, index) => ({
    id: `item-${index + 1}`,
    label: `Item ${index + 1}`,
    content: (
      <Container header={<Header variant="h3">Item {index + 1}</Header>} fitHeight={true}>
        <SpaceBetween size="xs">
          <Box>Description of item {index + 1}.</Box>
          <Link href="#">Learn more about item {index + 1}</Link>
          {wideContent && <div style={{ inlineSize: 1200 }}>Content wider than the item scrolls inside it.</div>}
        </SpaceBetween>
      </Container>
    ),
  }));

  const carousel = (
    <Carousel
      header={<Header variant="h2">Featured items</Header>}
      items={items}
      itemsPerPage={responsive ? responsiveItemsPerPage : undefined}
      controlsPosition={controlsPosition}
      pageIndicatorVariant={pageIndicatorVariant}
      loop={loop}
      autoRotate={autoRotate}
      fitHeight={fitHeight}
      renderAriaLive={({ firstIndex, lastIndex, totalItemsCount }) =>
        firstIndex === lastIndex
          ? `Item ${firstIndex} of ${totalItemsCount}`
          : `Showing items ${firstIndex} to ${lastIndex} of ${totalItemsCount}`
      }
    />
  );

  return (
    <SimplePage
      title="Carousel simple"
      i18n={{}}
      screenshotArea={{}}
      settings={
        <SpaceBetween size="s" direction="horizontal">
          <FormField label="Items">
            <Select
              selectedOption={{ value: itemsCount }}
              options={countOptions}
              onChange={({ detail }) => setUrlParams({ itemsCount: detail.selectedOption.value })}
            />
          </FormField>
          <FormField label="Controls position">
            <Select
              selectedOption={{ value: controlsPosition }}
              options={controlsPositionOptions}
              onChange={({ detail }) =>
                setUrlParams({ controlsPosition: detail.selectedOption.value as CarouselProps.ControlsPosition })
              }
            />
          </FormField>
          <FormField label="Page indicator">
            <Select
              selectedOption={{ value: pageIndicatorVariant }}
              options={indicatorOptions}
              onChange={({ detail }) =>
                setUrlParams({
                  pageIndicatorVariant: detail.selectedOption.value as CarouselProps.PageIndicatorVariant,
                })
              }
            />
          </FormField>
          <Checkbox checked={responsive} onChange={({ detail }) => setUrlParams({ responsive: detail.checked })}>
            Responsive items per page
          </Checkbox>
          <Checkbox checked={loop} onChange={({ detail }) => setUrlParams({ loop: detail.checked })}>
            Loop
          </Checkbox>
          <Checkbox checked={autoRotate} onChange={({ detail }) => setUrlParams({ autoRotate: detail.checked })}>
            Auto-rotate
          </Checkbox>
          <Checkbox checked={fitHeight} onChange={({ detail }) => setUrlParams({ fitHeight: detail.checked })}>
            Fit height (300px parent)
          </Checkbox>
          <Checkbox checked={wideContent} onChange={({ detail }) => setUrlParams({ wideContent: detail.checked })}>
            Wide content
          </Checkbox>
        </SpaceBetween>
      }
    >
      {fitHeight ? <div style={{ blockSize: 300 }}>{carousel}</div> : carousel}
    </SimplePage>
  );
}
