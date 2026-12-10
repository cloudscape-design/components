// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import React, { useContext } from 'react';
import { capitalize, range } from 'lodash';

import { Box, Checkbox, SpaceBetween } from '~components';
import Drawer, { DrawerProps } from '~components/drawer';

import AppContext, { AppContextType } from '../app/app-context';
import { SimplePage } from '../app/templates';
import { useResizableDrawerProps } from './use-resizable-drawer-props';

const accentColor = '#6237a7';
const bottomDrawerSize = 260;

type PageContext = React.Context<
  AppContextType<{
    backdrops?: string;
    tallContent?: boolean;
    resizable?: boolean;
  }>
>;

export default function () {
  const {
    urlParams: { backdrops: backdropsStr = 'top', tallContent = false, resizable = false },
    setUrlParams,
  } = useContext(AppContext as PageContext);
  const backdrops = backdropsStr.split(',').map(id => id.trim());
  const hasBackdrop = (id: string) => backdrops.includes(id);
  return (
    <SimplePage
      title="Drawer position: absolute"
      subtitle="This page demonstrates drawers with absolute position."
      i18n={{}}
      screenshotArea={{}}
      settings={
        <SpaceBetween size="xs" direction="horizontal">
          {['top', 'start', 'end', 'bottom-1', 'bottom-2'].map(id => (
            <Checkbox
              key={id}
              checked={hasBackdrop(id)}
              onChange={({ detail }) => {
                const next = detail.checked ? [...backdrops, id] : backdrops.filter(b => b !== id);
                setUrlParams({ backdrops: next.join(',') });
              }}
            >
              Show {id} backdrop
            </Checkbox>
          ))}
          <Checkbox checked={tallContent} onChange={({ detail }) => setUrlParams({ tallContent: detail.checked })}>
            Tall content
          </Checkbox>
          <Checkbox checked={resizable} onChange={({ detail }) => setUrlParams({ resizable: detail.checked })}>
            Resizable
          </Checkbox>
        </SpaceBetween>
      }
    >
      <div style={{ border: `1px solid ${accentColor}`, position: 'relative' }}>
        <div style={{ flex: 1, padding: 16 }}>
          {range(0, 50).map(i => (
            <div key={i}>Line {i + 1}</div>
          ))}
        </div>
        <AbsoluteDrawer
          header="Top"
          placement="top"
          offset={{ start: 200, end: 200 }}
          zIndex={1}
          size={260}
          backdrop={hasBackdrop('top')}
          tallContent={tallContent}
          resizable={resizable}
        />
        <AbsoluteDrawer
          header="Start"
          placement="start"
          offset={{ bottom: bottomDrawerSize }}
          zIndex={2}
          size={200}
          backdrop={hasBackdrop('start')}
          tallContent={tallContent}
          resizable={resizable}
        />
        <AbsoluteDrawer
          header="End"
          placement="end"
          offset={{ bottom: bottomDrawerSize }}
          zIndex={3}
          size={200}
          backdrop={hasBackdrop('end')}
          tallContent={tallContent}
          resizable={resizable}
        />
        <AbsoluteDrawer
          header="Bottom 1"
          placement="bottom"
          offset={{}}
          zIndex={4}
          size={bottomDrawerSize}
          backdrop={hasBackdrop('bottom-1')}
          tallContent={false}
          resizable={resizable}
        />
        <AbsoluteDrawer
          header="Bottom 2"
          placement="bottom"
          offset={{}}
          zIndex={5}
          size={200}
          backdrop={hasBackdrop('bottom-2')}
          tallContent={tallContent}
          resizable={resizable}
        />
      </div>
    </SimplePage>
  );
}

function AbsoluteDrawer({
  header,
  placement,
  offset,
  zIndex,
  size,
  backdrop,
  tallContent,
  resizable,
}: DrawerProps & { tallContent: boolean }) {
  const formatOffset = (offset?: DrawerProps.Offset) => JSON.stringify(offset, null, 2).replace(/"/g, '');
  const sizeProps = useResizableDrawerProps(!!resizable, size);
  return (
    <Drawer
      header={header}
      position="absolute"
      placement={placement}
      disableContentPaddings={true}
      offset={offset}
      zIndex={zIndex}
      backdrop={backdrop}
      {...sizeProps}
    >
      <div style={{ padding: 16 }}>
        {capitalize(placement)} drawer with size={size}px, {`offset=${formatOffset(offset)}`}, and zIndex={zIndex}
        {tallContent && range(0, 60).map(i => <Box key={i}>Content line {i + 1}</Box>)}
      </div>
    </Drawer>
  );
}
