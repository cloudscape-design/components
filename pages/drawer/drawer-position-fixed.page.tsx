// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import React, { useContext, useRef, useState } from 'react';
import { capitalize, range } from 'lodash';

import { Box, Button, ButtonProps, Checkbox, Select, SpaceBetween } from '~components';
import Drawer, { DrawerProps } from '~components/drawer';
import { colorBackgroundCellShaded as contentBackgroundColor } from '~design-tokens';

import AppContext, { AppContextType } from '../app/app-context';
import { SimplePage } from '../app/templates';
import { useResizableDrawerProps } from './use-resizable-drawer-props';

type PageContext = React.Context<
  AppContextType<{
    offsets?: boolean;
    backdrop?: boolean;
    tallContent?: boolean;
    footer?: boolean;
    placement?: DrawerProps.Placement;
    resizable?: boolean;
  }>
>;

const placementOptions = [{ value: 'top' }, { value: 'bottom' }, { value: 'start' }, { value: 'end' }];

export default function () {
  const {
    urlParams: {
      offsets = false,
      backdrop = false,
      tallContent = false,
      footer = false,
      placement = 'bottom',
      resizable = false,
    },
    setUrlParams,
  } = useContext(AppContext as PageContext);
  const [open, setOpen] = useState(true);
  const openButtonRef = useRef<ButtonProps.Ref>(null);
  const drawerRef = useRef<DrawerProps.Ref>(null);
  const offset = offsets ? { start: 50, end: 50, top: 50, bottom: 50 } : {};
  const size = placement === 'top' || placement === 'bottom' ? 400 : 300;
  const sizeProps = useResizableDrawerProps(resizable, size);
  const formatOffset = (offset?: DrawerProps.Offset) => JSON.stringify(offset, null, 2).replace(/"/g, '');
  return (
    <SimplePage
      title="Drawer position: fixed"
      subtitle="This page demonstrates drawers with fixed position."
      i18n={{}}
      screenshotArea={{}}
    >
      <Button
        ref={openButtonRef}
        onClick={() => {
          setOpen(true);
          drawerRef.current?.focus();
        }}
      >
        Open drawer
      </Button>

      <div>
        {range(0, 50).map(i => (
          <div key={i}>Line {i + 1}</div>
        ))}
      </div>

      <Drawer
        ref={drawerRef}
        position="fixed"
        placement={placement}
        offset={offset}
        disableContentPaddings={true}
        open={open}
        closeAction={{ ariaLabel: 'Close drawer' }}
        onClose={() => {
          setOpen(false);
          openButtonRef.current?.focus();
        }}
        backdrop={backdrop}
        {...sizeProps}
        header="Header"
        footer={footer ? <Button>Footer action</Button> : undefined}
      >
        <div style={{ padding: 16, background: contentBackgroundColor }}>
          <SpaceBetween size="xs">
            <Box>
              {capitalize(placement)} drawer with size={size}px and {`offset=${formatOffset(offset)}`}
            </Box>
            <Checkbox checked={offsets} onChange={({ detail }) => setUrlParams({ offsets: detail.checked })}>
              Use offsets
            </Checkbox>
            <Checkbox checked={backdrop} onChange={({ detail }) => setUrlParams({ backdrop: detail.checked })}>
              Show backdrop
            </Checkbox>
            <Checkbox checked={tallContent} onChange={({ detail }) => setUrlParams({ tallContent: detail.checked })}>
              Tall content
            </Checkbox>
            <Checkbox checked={footer} onChange={({ detail }) => setUrlParams({ footer: detail.checked })}>
              Show footer
            </Checkbox>
            <Checkbox checked={resizable} onChange={({ detail }) => setUrlParams({ resizable: detail.checked })}>
              Resizable
            </Checkbox>
            <Select
              inlineLabelText="Placement"
              options={placementOptions}
              selectedOption={placementOptions.find(o => o.value === placement) ?? null}
              onChange={({ detail }) =>
                setUrlParams({ placement: detail.selectedOption.value as DrawerProps.Placement })
              }
            />
            {tallContent && range(0, 60).map(i => <Box key={i}>Content line {i + 1}</Box>)}
          </SpaceBetween>
        </div>
      </Drawer>
    </SimplePage>
  );
}
