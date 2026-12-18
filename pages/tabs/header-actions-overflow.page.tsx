// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useState } from 'react';

import Box from '~components/box';
import ButtonDropdown from '~components/button-dropdown';
import SpaceBetween from '~components/space-between';
import Tabs, { TabsProps } from '~components/tabs';

import ScreenshotArea from '../utils/screenshot-area';

const i18nStrings: TabsProps.I18nStrings = {
  scrollLeftAriaLabel: 'Scroll left',
  scrollRightAriaLabel: 'Scroll right',
};

function createTabs(count: number, onDismiss: (id: string) => void): Array<TabsProps.Tab> {
  return Array.from({ length: count }, (_, index) => {
    const id = `tab-${index + 1}`;
    return {
      id,
      label: `Resource tab ${index + 1}`,
      dismissible: true,
      dismissLabel: `Close resource tab ${index + 1}`,
      onDismiss: () => onDismiss(id),
      content: `Content of resource tab ${index + 1}`,
    };
  });
}

function TabsWithHeaderActions({ initialCount }: { initialCount: number }) {
  const [ids, setIds] = useState(() => Array.from({ length: initialCount }, (_, index) => `tab-${index + 1}`));
  const [activeTabId, setActiveTabId] = useState(ids[0]);
  const dismiss = (id: string) => setIds(prev => prev.filter(item => item !== id));
  const tabs = createTabs(initialCount, dismiss).filter(tab => ids.includes(tab.id));

  return (
    <Tabs
      tabs={tabs}
      activeTabId={activeTabId}
      onChange={({ detail }) => setActiveTabId(detail.activeTabId)}
      i18nStrings={i18nStrings}
      actions={
        <ButtonDropdown
          variant="icon"
          ariaLabel="Tab actions"
          items={[
            { id: 'close-all', text: 'Close all tabs' },
            { id: 'close-others', text: 'Close other tabs' },
          ]}
          onItemClick={({ detail }) =>
            setIds(prev => (detail.id === 'close-all' ? [] : prev.filter(id => id === activeTabId)))
          }
        />
      }
    />
  );
}

const widths = ['100%', '800px', '400px', '240px', '180px'];

export default function TabsHeaderActionsOverflowPage() {
  return (
    <ScreenshotArea>
      <h1>Tabs header actions with overflowing tabs</h1>
      <SpaceBetween size="l">
        {widths.map(width => (
          <div key={width} style={{ inlineSize: width }}>
            <Box variant="h2">Many tabs, container width {width}</Box>
            <TabsWithHeaderActions initialCount={15} />
          </div>
        ))}
        <div style={{ inlineSize: '800px' }}>
          <Box variant="h2">Few tabs, container width 800px</Box>
          <TabsWithHeaderActions initialCount={2} />
        </div>
      </SpaceBetween>
    </ScreenshotArea>
  );
}
