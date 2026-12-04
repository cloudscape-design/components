// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { render } from '@testing-library/react';

import Autosuggest from '../../../lib/components/autosuggest';
import Drawer from '../../../lib/components/drawer';
import FileTokenGroup from '../../../lib/components/file-token-group';
import Multiselect from '../../../lib/components/multiselect';
import Select from '../../../lib/components/select';
import TableBody from '../../../lib/components/table-body';
import TableBodyCell from '../../../lib/components/table-body-cell';
import TableRoot from '../../../lib/components/table-root';
import TableRow from '../../../lib/components/table-row';

// Observing an element again while the browser delivers resize notifications (for example, because a component
// re-renders from inside a resize observer callback) leaves the new observation undelivered and fires
// "ResizeObserver loop completed with undelivered notifications". Components must therefore keep their
// observers across re-renders.

let observedElements: Element[] = [];

class FakeResizeObserver {
  observe(target: Element) {
    observedElements.push(target);
  }
  unobserve() {}
  disconnect() {}
}

const originalResizeObserver = window.ResizeObserver;
beforeEach(() => {
  observedElements = [];
  window.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;
});
afterEach(() => {
  window.ResizeObserver = originalResizeObserver;
});

const options = [
  { value: '1', label: 'One' },
  { value: '2', label: 'Two' },
];

const components: { name: string; renderWithLabel: (label: string) => React.ReactElement }[] = [
  {
    name: 'Select',
    renderWithLabel: label => <Select ariaLabel={label} options={options} selectedOption={null} onChange={() => {}} />,
  },
  {
    name: 'Select with expandToViewport',
    renderWithLabel: label => (
      <Select ariaLabel={label} options={options} selectedOption={null} onChange={() => {}} expandToViewport={true} />
    ),
  },
  {
    name: 'Multiselect',
    renderWithLabel: label => (
      <Multiselect ariaLabel={label} options={options} selectedOptions={[]} onChange={() => {}} />
    ),
  },
  {
    name: 'Autosuggest',
    renderWithLabel: label => <Autosuggest ariaLabel={label} options={options} value="" onChange={() => {}} />,
  },
  {
    name: 'FileTokenGroup',
    renderWithLabel: label => (
      <FileTokenGroup
        items={[{ file: new File([], label) }]}
        onDismiss={() => {}}
        i18nStrings={{ removeFileAriaLabel: () => '', limitShowFewer: '', limitShowMore: '' }}
      />
    ),
  },
  {
    name: 'TableRoot',
    renderWithLabel: label => (
      <TableRoot ariaLabel={label}>
        <TableBody>
          <TableRow>
            <TableBodyCell>{label}</TableBodyCell>
          </TableRow>
        </TableBody>
      </TableRoot>
    ),
  },
  {
    name: 'Drawer with footer',
    renderWithLabel: label => <Drawer footer={label}>{label}</Drawer>,
  },
];

test.each(components)(
  '$name keeps observing the same elements without re-observing them when re-rendered',
  ({ renderWithLabel }) => {
    const { rerender } = render(renderWithLabel('first'));
    expect(observedElements.length).toBeGreaterThan(0);
    const observedAfterMount = [...observedElements];

    rerender(renderWithLabel('second'));
    rerender(renderWithLabel('third'));

    expect(observedElements).toEqual(observedAfterMount);
  }
);
