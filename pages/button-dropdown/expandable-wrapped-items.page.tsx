// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useContext, useEffect, useState } from 'react';

import ButtonDropdown, { ButtonDropdownProps } from '~components/button-dropdown';

import AppContext, { AppContextType } from '../app/app-context';
import { SimplePage } from '../app/templates';

type PageContext = React.Context<
  AppContextType<{
    expandToViewport?: boolean;
    // Pushes the button dropdown down so that its menu opens close to the bottom of the viewport.
    offsetTop?: string;
    // Starts the group without items and in the loading state until `window.__finishLoading()` is called.
    loading?: boolean;
  }>
>;

const INITIAL_ITEM_COUNT = 40;

// Items are long ARNs that wrap onto several lines, so the list is taller than the same list on single lines.
const getItemText = (index: number) =>
  `arn:aws:apprunner:ap-southeast-2:123456789012:autoscalingconfiguration/DefaultConfiguration/1/${String(index + 1).padStart(32, '0')}`;

const getItems = (count: number): ButtonDropdownProps.Item[] =>
  Array.from({ length: count }, (_, index) => ({ id: `item-${index + 1}`, text: getItemText(index) }));

// Hooks for integration and visual tests: a click outside of the dropdown closes it,
// so content changes while the dropdown stays open can only come from the page itself.
declare global {
  interface Window {
    __addItem?: () => void;
    __finishLoading?: () => void;
  }
}

export default function ExpandableWrappedItemsPage() {
  const { urlParams } = useContext(AppContext as PageContext);
  const expandToViewport = urlParams.expandToViewport ?? false;
  const loading = urlParams.loading ?? false;
  const [count, setCount] = useState(loading ? 0 : INITIAL_ITEM_COUNT);
  const [status, setStatus] = useState<ButtonDropdownProps.AsyncLoadingStatusType>(loading ? 'loading' : 'finished');

  useEffect(() => {
    window.__addItem = () => setCount(count => count + 1);
    window.__finishLoading = () => {
      setCount(INITIAL_ITEM_COUNT);
      setStatus('finished');
    };
    return () => {
      delete window.__addItem;
      delete window.__finishLoading;
    };
  }, []);

  return (
    <SimplePage title="Expandable group with wrapped items" screenshotArea={{}}>
      <div style={{ paddingBlockStart: Number(urlParams.offsetTop ?? 0) }}>
        <ButtonDropdown
          id="wrapped-items"
          expandableGroups={true}
          expandToViewport={expandToViewport}
          items={[{ id: 'group', text: 'Resources', items: getItems(count) }]}
          getExpandableItemsAsyncLoadingState={() => status}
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
      </div>
    </SimplePage>
  );
}
