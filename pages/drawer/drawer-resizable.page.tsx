// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import React, { useContext, useRef, useState } from 'react';
import { range } from 'lodash';

import { useContainerQuery } from '@cloudscape-design/component-toolkit';

import { Box, Button, Checkbox, FormField, Input, Select, SpaceBetween } from '~components';
import Drawer, { DrawerProps } from '~components/drawer';
import { colorBackgroundContainerContent, colorBorderDividerDefault } from '~design-tokens';

import AppContext, { AppContextType } from '../app/app-context';
import { SimplePage } from '../app/templates';

type PageContext = React.Context<
  AppContextType<{
    resizable?: boolean;
    position?: DrawerProps.Position;
    placement?: DrawerProps.Placement;
    offsets?: boolean;
    tallContent?: boolean;
    footer?: boolean;
    backdrop?: boolean;
    noSize?: boolean;
    ignoreResize?: boolean;
    minSize?: string;
    maxSize?: string;
    keepGap?: boolean;
  }>
>;

const accentColor = '#6237a7';
const controlsWidth = 300;
// Height of the dev pages header, which holds the theme switches.
const headerHeight = 40;
const defaultSideSize = 300;
const defaultBlockSize = 200;
const positionOptions = [{ value: 'fixed' }, { value: 'absolute' }, { value: 'static' }, { value: 'sticky' }];
const placementOptions = [{ value: 'end' }, { value: 'start' }, { value: 'top' }, { value: 'bottom' }];
const i18nStrings = {
  resizeHandleAriaLabel: 'Resize drawer',
  resizeHandleTooltipText: 'Drag or use arrow keys to resize',
};
const toNumber = (value?: string) => (value && !isNaN(Number(value)) ? Number(value) : undefined);

export default function () {
  const {
    urlParams: {
      resizable = true,
      position = 'fixed',
      placement = 'end',
      offsets = false,
      tallContent = false,
      footer = false,
      backdrop = false,
      noSize = false,
      ignoreResize = false,
      minSize,
      maxSize,
      keepGap = false,
    },
    setUrlParams,
  } = useContext(AppContext as PageContext);
  const isSide = placement === 'start' || placement === 'end';
  const [sideSize, setSideSize] = useState(defaultSideSize);
  const [blockSize, setBlockSize] = useState(defaultBlockSize);
  const size = isSide ? sideSize : blockSize;
  const [lastEventSize, setLastEventSize] = useState<number | null>(null);
  const [eventCount, setEventCount] = useState(0);
  const [open, setOpen] = useState(true);
  const drawerRef = useRef<DrawerProps.Ref>(null);

  const drawer = (
    <Drawer
      ref={drawerRef}
      position={position}
      placement={placement}
      offset={offsets ? { start: 50, end: 50, top: 50, bottom: 50 } : undefined}
      resizable={resizable}
      size={noSize ? undefined : size}
      minSize={toNumber(minSize)}
      maxSize={toNumber(maxSize)}
      onResize={({ detail }) => {
        setLastEventSize(detail.size);
        setEventCount(count => count + 1);
        if (!ignoreResize) {
          (isSide ? setSideSize : setBlockSize)(detail.size);
        }
      }}
      open={open}
      closeAction={{ ariaLabel: 'Close drawer' }}
      onClose={() => setOpen(false)}
      backdrop={backdrop}
      header="Resizable drawer"
      footer={footer ? <Button>Footer action</Button> : undefined}
      i18nStrings={i18nStrings}
    >
      <SpaceBetween size="xs">
        <Box>
          position={position}, placement={placement}
        </Box>
        {tallContent && range(0, 60).map(i => <Box key={i}>Content line {i + 1}</Box>)}
      </SpaceBetween>
    </Drawer>
  );

  const lines = (count: number) => range(0, count).map(i => <div key={i}>Line {i + 1}</div>);
  // A sticky drawer with start or end placement falls back to static.
  const inFlow = position === 'static' || (position === 'sticky' && isSide);
  const drawerFirst = placement === 'start' || placement === 'top';

  // The controls dock on the side opposite to the drawer and stay above it, so they can be reached at any drawer size.
  const dock = ({ end: 'start', start: 'end', top: 'bottom', bottom: 'top' } as const)[placement];
  const dockedOnSide = dock === 'start' || dock === 'end';
  const [controlsHeight, controlsRef] = useContainerQuery(entry => entry.borderBoxHeight);
  const divider = `1px solid ${colorBorderDividerDefault}`;
  const dockStyles: Record<typeof dock, React.CSSProperties> = {
    start: {
      insetBlockStart: headerHeight,
      insetBlockEnd: 0,
      insetInlineStart: 0,
      inlineSize: controlsWidth,
      borderInlineEnd: divider,
    },
    end: {
      insetBlockStart: headerHeight,
      insetBlockEnd: 0,
      insetInlineEnd: 0,
      inlineSize: controlsWidth,
      borderInlineStart: divider,
    },
    top: { insetBlockStart: headerHeight, insetInline: 0, maxBlockSize: '45vh', borderBlockEnd: divider },
    bottom: { insetBlockEnd: 0, insetInline: 0, maxBlockSize: '45vh', borderBlockStart: divider },
  };
  const pagePadding: Record<typeof dock, React.CSSProperties> = {
    start: { paddingInlineStart: controlsWidth },
    end: { paddingInlineEnd: controlsWidth },
    top: { paddingBlockStart: controlsHeight ?? 0 },
    bottom: { paddingBlockEnd: controlsHeight ?? 0 },
  };
  const controls = (
    <div
      ref={controlsRef}
      data-testid="controls"
      style={{
        position: 'fixed',
        // Above the drawer (830), below dropdowns (2000).
        zIndex: 1500,
        boxSizing: 'border-box',
        overflowY: 'auto',
        padding: 12,
        background: colorBackgroundContainerContent,
        ...dockStyles[dock],
      }}
    >
      <SpaceBetween
        size="s"
        direction={dockedOnSide ? 'vertical' : 'horizontal'}
        alignItems={dockedOnSide ? undefined : 'end'}
      >
        <Box variant="h3">Options</Box>
        <Box data-testid="size-readout">
          size prop: {noSize ? 'not set' : size}, last onResize size: {lastEventSize ?? 'none'}, onResize calls:{' '}
          {eventCount}
        </Box>
        <Select
          inlineLabelText="Position"
          expandToViewport={true}
          options={positionOptions}
          selectedOption={positionOptions.find(o => o.value === position) ?? null}
          onChange={({ detail }) => setUrlParams({ position: detail.selectedOption.value as DrawerProps.Position })}
        />
        <Select
          inlineLabelText="Placement"
          expandToViewport={true}
          options={placementOptions}
          selectedOption={placementOptions.find(o => o.value === placement) ?? null}
          onChange={({ detail }) => setUrlParams({ placement: detail.selectedOption.value as DrawerProps.Placement })}
        />
        <FormField label="minSize (default 200)">
          <Input
            type="number"
            value={minSize ?? ''}
            onChange={({ detail }) => setUrlParams({ minSize: detail.value })}
          />
        </FormField>
        <FormField label="maxSize (default: available space)">
          <Input
            type="number"
            value={maxSize ?? ''}
            onChange={({ detail }) => setUrlParams({ maxSize: detail.value })}
          />
        </FormField>
        <Checkbox checked={resizable} onChange={({ detail }) => setUrlParams({ resizable: detail.checked })}>
          Resizable
        </Checkbox>
        <Checkbox checked={offsets} onChange={({ detail }) => setUrlParams({ offsets: detail.checked })}>
          Offsets of 50px
        </Checkbox>
        <Checkbox checked={tallContent} onChange={({ detail }) => setUrlParams({ tallContent: detail.checked })}>
          Tall content
        </Checkbox>
        <Checkbox checked={footer} onChange={({ detail }) => setUrlParams({ footer: detail.checked })}>
          Footer
        </Checkbox>
        <Checkbox checked={backdrop} onChange={({ detail }) => setUrlParams({ backdrop: detail.checked })}>
          Backdrop
        </Checkbox>
        <Checkbox checked={noSize} onChange={({ detail }) => setUrlParams({ noSize: detail.checked })}>
          Do not set size
        </Checkbox>
        <Checkbox checked={ignoreResize} onChange={({ detail }) => setUrlParams({ ignoreResize: detail.checked })}>
          Do not save the size in onResize
        </Checkbox>
        <Button
          onClick={() => {
            setSideSize(defaultSideSize);
            setBlockSize(defaultBlockSize);
          }}
        >
          Reset size
        </Button>
        <Button onClick={() => setOpen(true)}>Open drawer</Button>
        <Button onClick={() => drawerRef.current?.setSize(250)}>ref.setSize(250)</Button>
        <Button onClick={() => drawerRef.current?.setSize(0)}>ref.setSize(0)</Button>
        <Button onClick={() => drawerRef.current?.setSize(100000)}>ref.setSize(100000)</Button>
      </SpaceBetween>
    </div>
  );

  return (
    <div style={pagePadding[dock]}>
      {controls}
      <SimplePage
        title="Drawer: resizable"
        subtitle="One resizable drawer with every option, and two drawers that share one container."
      >
        <SpaceBetween size="l">
          <Box variant="h2">One drawer</Box>
          {inFlow ? (
            <div
              style={{
                border: `1px solid ${accentColor}`,
                display: 'flex',
                flexDirection: isSide ? 'row' : 'column',
                blockSize: 420,
              }}
            >
              {drawerFirst && drawer}
              <div style={{ flex: 1, minInlineSize: 0, minBlockSize: 0, overflow: 'auto', padding: 16 }}>
                {lines(40)}
              </div>
              {!drawerFirst && drawer}
            </div>
          ) : position === 'sticky' ? (
            <div style={{ border: `1px solid ${accentColor}`, blockSize: 420, overflow: 'auto' }}>
              {drawerFirst && drawer}
              <div style={{ padding: 16 }}>{lines(40)}</div>
              {!drawerFirst && drawer}
            </div>
          ) : (
            <div
              style={{ border: `1px solid ${accentColor}`, position: 'relative', blockSize: 420, overflow: 'hidden' }}
            >
              <div style={{ padding: 16 }}>
                {position === 'fixed' ? 'The fixed drawer is attached to the window.' : lines(15)}
              </div>
              {drawer}
            </div>
          )}

          <Box variant="h2">Two drawers in one container</Box>
          <Checkbox checked={keepGap} onChange={({ detail }) => setUrlParams({ keepGap: detail.checked })}>
            Use maxSize to keep 100px between the two drawers
          </Checkbox>
          <TwoDrawers resizable={resizable} keepGap={keepGap} />

          <Box variant="h2">Page content</Box>
          <div>{lines(40)}</div>
        </SpaceBetween>
      </SimplePage>
    </div>
  );
}

function TwoDrawers({ resizable, keepGap }: { resizable: boolean; keepGap: boolean }) {
  const [containerWidth, containerRef] = useContainerQuery(entry => entry.contentBoxWidth);
  const [startSize, setStartSize] = useState(250);
  const [endSize, setEndSize] = useState(250);
  const maxFor = (otherSize: number) => (keepGap && containerWidth ? containerWidth - otherSize - 100 : undefined);
  return (
    <div
      ref={containerRef}
      style={{ border: `1px solid ${accentColor}`, position: 'relative', blockSize: 300, overflow: 'hidden' }}
    >
      <Drawer
        position="absolute"
        placement="start"
        zIndex={1}
        resizable={resizable}
        size={startSize}
        maxSize={maxFor(endSize)}
        onResize={({ detail }) => setStartSize(detail.size)}
        header="Start"
        i18nStrings={i18nStrings}
      >
        size={startSize}
      </Drawer>
      <Drawer
        position="absolute"
        placement="end"
        zIndex={2}
        resizable={resizable}
        size={endSize}
        maxSize={maxFor(startSize)}
        onResize={({ detail }) => setEndSize(detail.size)}
        header="End"
        i18nStrings={i18nStrings}
      >
        size={endSize}
      </Drawer>
    </div>
  );
}
