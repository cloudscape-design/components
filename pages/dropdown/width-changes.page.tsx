// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useState } from 'react';

import Button from '~components/button';
import Dropdown from '~components/dropdown/internal';
import SpaceBetween from '~components/space-between';

import { useAppContext } from '../app/app-context';
import { SimplePage } from '../app/templates';

export default function DropdownWidthChangesPage() {
  const { urlParams } = useAppContext<'expandToViewport' | 'longContent' | 'triggerOffset'>();
  const [open, setOpen] = useState(false);
  const [minWidth, setMinWidth] = useState<number>();
  const [maxWidth, setMaxWidth] = useState<number>();
  const optionText = (index: number) =>
    urlParams.longContent === true ? `Option ${index} `.repeat(60) : `Option ${index}`;

  return (
    <SimplePage title="Dropdown width constraints that change while open">
      <SpaceBetween size="s" direction="horizontal">
        <Button data-testid="set-min-width" onClick={() => setMinWidth(550)}>
          Set minimum width to 550px
        </Button>
        <Button data-testid="set-max-width" onClick={() => setMaxWidth(250)}>
          Set maximum width to 250px
        </Button>
      </SpaceBetween>
      <div style={{ inlineSize: 200, marginInlineStart: Number(urlParams.triggerOffset) || 0 }}>
        <Dropdown
          trigger={
            <Button data-testid="trigger" onClick={() => setOpen(!open)}>
              Toggle dropdown
            </Button>
          }
          open={open}
          minWidth={minWidth}
          maxWidth={maxWidth}
          expandToViewport={urlParams.expandToViewport === true}
          content={
            <div data-testid="content">
              {[0, 1, 2, 3].map(index => (
                <div key={index}>{optionText(index)}</div>
              ))}
            </div>
          }
        />
      </div>
    </SimplePage>
  );
}
