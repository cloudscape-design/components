// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useContext, useEffect, useState } from 'react';

import ButtonDropdown, { ButtonDropdownProps } from '~components/button-dropdown';

import AppContext, { AppContextType } from '../app/app-context';
import { SimplePage } from '../app/templates';

type PageContext = React.Context<AppContextType<{ expandToViewport?: boolean }>>;

const INITIAL_ITEM_COUNT = 40;

// Items are long ARNs that wrap onto several lines, so the list is taller than the same list on single lines.
const getItemText = (index: number) =>
  `arn:aws:apprunner:ap-southeast-2:123456789012:autoscalingconfiguration/DefaultConfiguration/1/${String(index + 1).padStart(32, '0')}`;

const getItems = (count: number): ButtonDropdownProps.Item[] =>
  Array.from({ length: count }, (_, index) => ({ id: `item-${index + 1}`, text: getItemText(index) }));

// Hook for integration tests: a click outside of the dropdown closes it,
// so content changes while the dropdown stays open can only come from the page itself.
declare global {
  interface Window {
    __addItem?: () => void;
  }
}

export default function ExpandableWrappedItemsPage() {
  const { urlParams } = useContext(AppContext as PageContext);
  const expandToViewport = urlParams.expandToViewport ?? false;
  const [count, setCount] = useState(INITIAL_ITEM_COUNT);

  useEffect(() => {
    window.__addItem = () => setCount(count => count + 1);
    return () => {
      delete window.__addItem;
    };
  }, []);

  return (
    <SimplePage title="Expandable group with wrapped items" screenshotArea={{}}>
      <ButtonDropdown
        id="wrapped-items"
        expandableGroups={true}
        expandToViewport={expandToViewport}
        items={[{ id: 'group', text: 'Resources', items: getItems(count) }]}
        getExpandableItemsAsyncLoadingState={() => 'finished'}
        asyncLoadingProps={{
          loadingText: () => 'Loading resources',
          finishedText: () => 'All resources loaded',
          errorText: () => 'Error loading resources',
          recoveryText: 'Retry',
          empty: () => 'No resources',
        }}
      >
        Actions
      </ButtonDropdown>
    </SimplePage>
  );
}
