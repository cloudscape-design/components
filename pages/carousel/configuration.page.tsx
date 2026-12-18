// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useContext, useEffect, useState } from 'react';

import {
  Box,
  Button,
  Container,
  FormField,
  Grid,
  Header,
  Input,
  Link,
  Select,
  SpaceBetween,
  Toggle,
} from '~components';
import Carousel, { CarouselProps } from '~components/carousel';
import { colorBackgroundCellShaded } from '~design-tokens';

import AppContext, { AppContextType } from '../app/app-context';
import { SimplePage } from '../app/templates';

type ItemContent = 'container-media' | 'container' | 'text' | 'mixed' | 'wide';
type AccessibleName = 'header' | 'ariaLabel' | 'ariaLabelledby';

type PageContext = React.Context<
  AppContextType<{
    itemContent: ItemContent;
    itemsCount: string;
    accessibleName: AccessibleName;
    itemsPerPage: string;
    controlsPosition: CarouselProps.ControlsPosition;
    pageIndicatorVariant: CarouselProps.PageIndicatorVariant;
    fitHeight: boolean;
    loop: boolean;
    autoRotate: boolean;
    autoRotateInterval: string;
    parentWidth: string;
    zoom: boolean;
  }>
>;

const EXTERNAL_LABEL_ID = 'carousel-external-label';
const FIT_HEIGHT_PARENT = 320;

const itemContentOptions: Array<{ value: ItemContent; label: string }> = [
  { value: 'container-media', label: 'Container with media' },
  { value: 'container', label: 'Container' },
  { value: 'text', label: 'Plain text' },
  { value: 'mixed', label: 'Containers of mixed height' },
  { value: 'wide', label: 'Content wider than the item' },
];

const accessibleNameOptions: Array<{ value: AccessibleName; label: string }> = [
  { value: 'header', label: 'header' },
  { value: 'ariaLabel', label: 'ariaLabel' },
  { value: 'ariaLabelledby', label: 'ariaLabelledby' },
];

const itemsCountOptions = ['1', '2', '3', '5', '7', '8', '12', '25'].map(value => ({ value }));
const itemsPerPageOptions = ['1', '2', '3', '4', '5', '6'].map(value => ({ value }));
const controlsPositionOptions = ['bottom', 'sides'].map(value => ({ value }));
const pageIndicatorOptions = ['dots', 'numbers'].map(value => ({ value }));
const autoRotateIntervalOptions = [
  { value: '1000', label: '1000 (raised to 5000)' },
  { value: '5000', label: '5000' },
  { value: '8000', label: '8000' },
  { value: '15000', label: '15000' },
];
const parentWidthOptions = [
  { value: 'full', label: 'Full width' },
  ...['1024', '768', '600', '480', '320'].map(value => ({ value, label: `${value} px` })),
];

// `prefers-reduced-motion` comes from the OS, so the page can report it but not set it.
function usePrefersReducedMotion(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return prefersReducedMotion;
}

// `itemsPerPage` is kept in the URL as "items[@minWidth]" entries joined by "|", for example "1|2@600|3@900".
function parseItemsPerPage(value: string): CarouselProps.ItemsLayout[] {
  return value
    .split('|')
    .filter(Boolean)
    .map(entry => {
      const [items, minWidth] = entry.split('@');
      return minWidth ? { items: Number(items), minWidth: Number(minWidth) } : { items: Number(items) };
    });
}

function serializeItemsPerPage(entries: ReadonlyArray<CarouselProps.ItemsLayout>): string {
  return entries.map(({ items, minWidth }) => (minWidth ? `${items}@${minWidth}` : `${items}`)).join('|');
}

function formatItemsPerPage(entries: ReadonlyArray<CarouselProps.ItemsLayout>): string {
  const formatted = entries.map(({ items, minWidth }) =>
    minWidth ? `{ items: ${items}, minWidth: ${minWidth} }` : `{ items: ${items} }`
  );
  return `[${formatted.join(', ')}]`;
}

function createItems(content: ItemContent, count: number): CarouselProps.Item[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `item-${index + 1}`,
    label: `Item ${index + 1}`,
    content: renderItemContent(content, index + 1),
  }));
}

function renderItemContent(content: ItemContent, itemNumber: number) {
  const header = <Header variant="h3">Item {itemNumber}</Header>;

  switch (content) {
    case 'text':
      return (
        <Box variant="h3" textAlign="center" padding="xxl">
          Item {itemNumber}
        </Box>
      );
    case 'mixed':
      return (
        <Container header={header} fitHeight={true}>
          <SpaceBetween size="xs">
            {Array.from({ length: (itemNumber % 3) + 1 }, (_, line) => (
              <Box key={line}>
                Line {line + 1} of item {itemNumber}.
              </Box>
            ))}
          </SpaceBetween>
        </Container>
      );
    case 'wide':
      return (
        <Container header={header} fitHeight={true}>
          <div style={{ inlineSize: 1200 }}>Content wider than the item scrolls horizontally inside it.</div>
        </Container>
      );
    case 'container-media':
      return (
        <Container
          header={header}
          fitHeight={true}
          media={{
            position: 'top',
            height: 160,
            content: <div style={{ blockSize: '100%', background: colorBackgroundCellShaded }} />,
          }}
        >
          <SpaceBetween size="xs">
            <Box>Description of item {itemNumber}.</Box>
            <Link href="#">Learn more about item {itemNumber}</Link>
          </SpaceBetween>
        </Container>
      );
    case 'container':
    default:
      return (
        <Container header={header} fitHeight={true}>
          <SpaceBetween size="xs">
            <Box>Description of item {itemNumber}.</Box>
            <Link href="#">Learn more about item {itemNumber}</Link>
          </SpaceBetween>
        </Container>
      );
  }
}

export default function CarouselConfigurationPage() {
  const {
    urlParams: {
      itemContent = 'container-media',
      itemsCount = '5',
      accessibleName = 'header',
      itemsPerPage = '1',
      controlsPosition = 'bottom',
      pageIndicatorVariant = 'dots',
      fitHeight = false,
      loop = true,
      autoRotate = false,
      autoRotateInterval = '5000',
      parentWidth = 'full',
      zoom = false,
      direction,
      motionDisabled,
    },
    setUrlParams,
  } = useContext(AppContext as PageContext);

  const itemsPerPageEntries = parseItemsPerPage(itemsPerPage);
  const isRtl = direction === 'rtl';
  const prefersReducedMotion = usePrefersReducedMotion();

  function setItemsPerPage(entries: ReadonlyArray<CarouselProps.ItemsLayout>) {
    setUrlParams({ itemsPerPage: serializeItemsPerPage(entries) });
  }

  function updateEntry(index: number, update: Partial<CarouselProps.ItemsLayout>) {
    setItemsPerPage(itemsPerPageEntries.map((entry, i) => (i === index ? { ...entry, ...update } : entry)));
  }

  // `direction` is applied to the document before React renders, so it only takes effect after a reload.
  function setDirection(rtl: boolean) {
    setUrlParams({ direction: rtl ? 'rtl' : 'ltr' });
    window.location.reload();
  }

  const carousel = (
    <Carousel
      items={createItems(itemContent, Number(itemsCount))}
      header={accessibleName === 'header' ? <Header variant="h2">Carousel title</Header> : undefined}
      ariaLabel={accessibleName === 'ariaLabel' ? 'Carousel title' : undefined}
      ariaLabelledby={accessibleName === 'ariaLabelledby' ? EXTERNAL_LABEL_ID : undefined}
      itemsPerPage={itemsPerPageEntries}
      controlsPosition={controlsPosition}
      pageIndicatorVariant={pageIndicatorVariant}
      fitHeight={fitHeight}
      loop={loop}
      autoRotate={autoRotate}
      autoRotateInterval={Number(autoRotateInterval)}
      renderAriaLive={({ firstIndex, lastIndex, totalItemsCount }) =>
        firstIndex === lastIndex
          ? `Item ${firstIndex} of ${totalItemsCount}`
          : `Showing items ${firstIndex} to ${lastIndex} of ${totalItemsCount}`
      }
    />
  );

  return (
    <SimplePage title="Carousel configuration" i18n={{}} screenshotArea={{}}>
      <Grid gridDefinition={[{ colspan: { default: 12, m: 4 } }, { colspan: { default: 12, m: 8 } }]}>
        <Container
          header={
            <Header variant="h2" description="Each field sets one Carousel property.">
              Properties
            </Header>
          }
        >
          <SpaceBetween size="l">
            <SpaceBetween size="s">
              <Box variant="h3">Content</Box>
              <FormField label="Item content">
                <Select
                  selectedOption={itemContentOptions.find(option => option.value === itemContent) ?? null}
                  options={itemContentOptions}
                  onChange={({ detail }) => setUrlParams({ itemContent: detail.selectedOption.value as ItemContent })}
                />
              </FormField>
              <FormField label="Number of items">
                <Select
                  selectedOption={{ value: itemsCount }}
                  options={itemsCountOptions}
                  onChange={({ detail }) => setUrlParams({ itemsCount: detail.selectedOption.value })}
                />
              </FormField>
              <FormField label="Accessible name" description="The property that names the carousel.">
                <Select
                  selectedOption={accessibleNameOptions.find(option => option.value === accessibleName) ?? null}
                  options={accessibleNameOptions}
                  onChange={({ detail }) =>
                    setUrlParams({ accessibleName: detail.selectedOption.value as AccessibleName })
                  }
                />
              </FormField>
            </SpaceBetween>

            <SpaceBetween size="s">
              <Box variant="h3">Layout</Box>
              <FormField
                label="itemsPerPage"
                description="The carousel uses the entry with the largest minimum width that fits its width. Leave the minimum width empty for the smallest widths."
              >
                <SpaceBetween size="s">
                  {itemsPerPageEntries.map((entry, index) => (
                    <SpaceBetween key={index} size="xxs">
                      <FormField label={`Items per page (entry ${index + 1})`}>
                        <Select
                          selectedOption={{ value: `${entry.items}` }}
                          options={itemsPerPageOptions}
                          onChange={({ detail }) => updateEntry(index, { items: Number(detail.selectedOption.value) })}
                        />
                      </FormField>
                      <FormField label={`Minimum width in pixels (entry ${index + 1})`}>
                        <Input
                          type="number"
                          placeholder="Not set"
                          value={entry.minWidth !== undefined ? `${entry.minWidth}` : ''}
                          onChange={({ detail }) =>
                            updateEntry(index, { minWidth: detail.value ? Number(detail.value) : undefined })
                          }
                        />
                      </FormField>
                      {itemsPerPageEntries.length > 1 && (
                        <Button
                          variant="inline-link"
                          onClick={() => setItemsPerPage(itemsPerPageEntries.filter((_, i) => i !== index))}
                        >
                          Remove entry {index + 1}
                        </Button>
                      )}
                    </SpaceBetween>
                  ))}
                  <Button onClick={() => setItemsPerPage([...itemsPerPageEntries, { items: 1, minWidth: 600 }])}>
                    Add entry
                  </Button>
                  <Box variant="code">{formatItemsPerPage(itemsPerPageEntries)}</Box>
                </SpaceBetween>
              </FormField>
              <FormField label="controlsPosition">
                <Select
                  selectedOption={{ value: controlsPosition }}
                  options={controlsPositionOptions}
                  onChange={({ detail }) =>
                    setUrlParams({ controlsPosition: detail.selectedOption.value as CarouselProps.ControlsPosition })
                  }
                />
              </FormField>
              <FormField label="pageIndicatorVariant" description="With more than 7 pages, dots display as numbers.">
                <Select
                  selectedOption={{ value: pageIndicatorVariant }}
                  options={pageIndicatorOptions}
                  onChange={({ detail }) =>
                    setUrlParams({
                      pageIndicatorVariant: detail.selectedOption.value as CarouselProps.PageIndicatorVariant,
                    })
                  }
                />
              </FormField>
              <Toggle checked={fitHeight} onChange={({ detail }) => setUrlParams({ fitHeight: detail.checked })}>
                fitHeight (the demo parent is {FIT_HEIGHT_PARENT} px tall)
              </Toggle>
            </SpaceBetween>

            <SpaceBetween size="s">
              <Box variant="h3">Rotation</Box>
              <Toggle checked={loop} onChange={({ detail }) => setUrlParams({ loop: detail.checked })}>
                loop (default on)
              </Toggle>
              <Toggle checked={autoRotate} onChange={({ detail }) => setUrlParams({ autoRotate: detail.checked })}>
                autoRotate
              </Toggle>
              <FormField label="autoRotateInterval" description="Milliseconds. A value below 5000 is raised to 5000.">
                <Select
                  selectedOption={autoRotateIntervalOptions.find(option => option.value === autoRotateInterval) ?? null}
                  options={autoRotateIntervalOptions}
                  disabled={!autoRotate}
                  onChange={({ detail }) => setUrlParams({ autoRotateInterval: detail.selectedOption.value })}
                />
              </FormField>
            </SpaceBetween>

            <SpaceBetween size="s">
              <Box variant="h3">Page conditions</Box>
              <FormField label="Parent width" description="Caps the width of the carousel's parent element.">
                <Select
                  selectedOption={parentWidthOptions.find(option => option.value === parentWidth) ?? null}
                  options={parentWidthOptions}
                  onChange={({ detail }) => setUrlParams({ parentWidth: detail.selectedOption.value })}
                />
              </FormField>
              <Toggle checked={isRtl} onChange={({ detail }) => setDirection(detail.checked)}>
                Right-to-left (reloads the page)
              </Toggle>
              <Toggle
                checked={motionDisabled}
                onChange={({ detail }) => setUrlParams({ motionDisabled: detail.checked })}
              >
                Disable motion (disableMotion from global styles)
              </Toggle>
              <Box variant="small">
                prefers-reduced-motion is {prefersReducedMotion ? '"reduce"' : '"no-preference"'}. The components
                respect it automatically. Only the OS or the browser dev tools can change it, not this page.
              </Box>
              <Toggle checked={zoom} onChange={({ detail }) => setUrlParams({ zoom: detail.checked })}>
                Zoom 200%
              </Toggle>
            </SpaceBetween>
          </SpaceBetween>
        </Container>

        <div style={{ zoom: zoom ? 2 : undefined }}>
          {accessibleName === 'ariaLabelledby' && (
            <div id={EXTERNAL_LABEL_ID}>
              <Box variant="h2">Carousel title</Box>
            </div>
          )}
          <div style={{ maxInlineSize: parentWidth === 'full' ? undefined : Number(parentWidth) }}>
            {fitHeight ? <div style={{ blockSize: FIT_HEIGHT_PARENT }}>{carousel}</div> : carousel}
          </div>
        </div>
      </Grid>
    </SimplePage>
  );
}
