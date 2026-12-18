// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useRef } from 'react';
import { fireEvent, render } from '@testing-library/react';

import {
  SingleTabStopNavigationProvider,
  useSingleTabStopNavigation,
} from '@cloudscape-design/component-toolkit/internal';

import InteractiveGridContent from '../../../../../lib/components/internal/components/interactive-grid-content';
import { useComplexContentElement } from '../../../../../lib/components/internal/components/interactive-grid-content/complex-content-scope';
import SegmentedControl from '../../../../../lib/components/segmented-control';
import Slider from '../../../../../lib/components/slider';

function Button({ label }: { label: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const { tabIndex } = useSingleTabStopNavigation(ref);
  return (
    <button ref={ref} tabIndex={tabIndex}>
      {label}
    </button>
  );
}

function Input({ label }: { label: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const { tabIndex } = useComplexContentElement(ref);
  return <input ref={ref} tabIndex={tabIndex} aria-label={label} />;
}

function renderInContainer(navigationActive = true) {
  return render(
    <SingleTabStopNavigationProvider navigationActive={navigationActive} getNextFocusTarget={() => null}>
      <InteractiveGridContent ariaLabel="Filter" hint="Press Enter to interact">
        <Input label="Name" />
        <Button label="Apply" />
      </InteractiveGridContent>
    </SingleTabStopNavigationProvider>
  );
}

describe('InteractiveGridContent', () => {
  test('is one labelled stop, and mutes the elements inside', () => {
    const { getByRole, getByLabelText } = renderInContainer();
    getByRole('group', { name: 'Filter' });
    expect(getByLabelText('Name')).toHaveAttribute('tabindex', '-1');
    expect(getByRole('button', { name: 'Apply' })).toHaveAttribute('tabindex', '-1');
  });

  test.each(['Enter', 'F2'])('%s on the group moves focus inside and restores the tab indices', key => {
    const { getByRole, getByLabelText } = renderInContainer();
    const group = getByRole('group', { name: 'Filter' });
    group.focus();
    fireEvent.keyDown(group, { key });
    expect(getByLabelText('Name')).toHaveFocus();
    expect(getByLabelText('Name')).not.toHaveAttribute('tabindex', '-1');
    expect(getByRole('button', { name: 'Apply' })).not.toHaveAttribute('tabindex', '-1');
  });

  test.each(['Escape', 'F2'])('%s inside returns focus to the group', key => {
    const { getByRole, getByLabelText } = renderInContainer();
    const group = getByRole('group', { name: 'Filter' });
    fireEvent.keyDown(group, { key: 'Enter' });
    fireEvent.keyDown(getByLabelText('Name'), { key });
    expect(group).toHaveFocus();
    expect(getByLabelText('Name')).toHaveAttribute('tabindex', '-1');
  });

  test('ignores Escape that an element inside already handled', () => {
    const { getByRole, getByLabelText } = renderInContainer();
    fireEvent.keyDown(getByRole('group', { name: 'Filter' }), { key: 'Enter' });
    getByLabelText('Name').addEventListener('keydown', event => event.preventDefault());
    fireEvent.keyDown(getByLabelText('Name'), { key: 'Escape' });
    expect(getByLabelText('Name')).toHaveFocus();
  });

  test('focus that reaches an element inside counts as entering the group', () => {
    const { getByRole, getByLabelText } = renderInContainer();
    fireEvent.focus(getByLabelText('Name'));
    expect(getByRole('button', { name: 'Apply' })).not.toHaveAttribute('tabindex', '-1');
  });

  test('Tab past the last element inside returns focus to the group', () => {
    const { getByRole, container } = renderInContainer();
    const group = getByRole('group', { name: 'Filter' });
    fireEvent.keyDown(group, { key: 'Enter' });
    const trailingTrap = group.lastElementChild as HTMLElement;
    expect(trailingTrap).toHaveAttribute('tabindex', '0');
    fireEvent.focus(trailingTrap);
    expect(group).toHaveFocus();
    expect(container.querySelector('input')).toHaveAttribute('tabindex', '-1');
  });

  test('Shift+Tab past the first element inside returns focus to the group', () => {
    const { getByRole } = renderInContainer();
    const group = getByRole('group', { name: 'Filter' });
    fireEvent.keyDown(group, { key: 'Enter' });
    fireEvent.focus(group.firstElementChild as HTMLElement);
    expect(group).toHaveFocus();
  });

  test('takes the tab traps out of the tab order while the group is inactive', () => {
    const { getByRole } = renderInContainer();
    const group = getByRole('group', { name: 'Filter' });
    expect(group.firstElementChild).toHaveAttribute('tabindex', '-1');
    expect(group.lastElementChild).toHaveAttribute('tabindex', '-1');
  });

  test('shows the hint only when the group gets keyboard focus', () => {
    const { getByRole } = renderInContainer();
    const group = getByRole('group', { name: 'Filter' });
    group.focus();
    expect(document.body).not.toHaveTextContent('Press Enter to interact');
    group.blur();
    document.body.dataset.awsuiFocusVisible = 'true';
    try {
      group.focus();
      expect(document.body).toHaveTextContent('Press Enter to interact');
      fireEvent.keyDown(group, { key: 'Enter' });
      expect(document.body).not.toHaveTextContent('Press Enter to interact');
    } finally {
      delete document.body.dataset.awsuiFocusVisible;
    }
  });

  test('renders only its content when the container navigation is not active', () => {
    const { queryByRole, getByLabelText } = renderInContainer(false);
    expect(queryByRole('group')).toBeNull();
    expect(getByLabelText('Name')).not.toHaveAttribute('tabindex');
  });
});

describe('useComplexContentElement', () => {
  test('does nothing outside of the group', () => {
    const { getByLabelText } = render(
      <SingleTabStopNavigationProvider navigationActive={true} getNextFocusTarget={() => null}>
        <Input label="Name" />
      </SingleTabStopNavigationProvider>
    );
    expect(getByLabelText('Name')).not.toHaveAttribute('tabindex');
  });
});

describe('components that use the arrow keys themselves', () => {
  function renderSliderAndSegments(insideGroup: boolean) {
    const content = (
      <>
        <Slider value={5} min={0} max={10} ariaLabel="Size" onChange={() => {}} />
        <SegmentedControl
          label="View"
          selectedId="a"
          options={[
            { id: 'a', text: 'A' },
            { id: 'b', text: 'B' },
          ]}
          onChange={() => {}}
        />
      </>
    );
    return render(
      <SingleTabStopNavigationProvider navigationActive={true} getNextFocusTarget={() => null}>
        {insideGroup ? <InteractiveGridContent ariaLabel="Settings">{content}</InteractiveGridContent> : content}
      </SingleTabStopNavigationProvider>
    );
  }

  test('keep their own tab indices outside of a group', () => {
    const { getByRole } = renderSliderAndSegments(false);
    expect(getByRole('slider', { name: 'Size' })).toHaveAttribute('tabindex', '0');
    expect(getByRole('button', { name: 'A' })).toHaveAttribute('tabindex', '0');
    expect(getByRole('button', { name: 'B' })).toHaveAttribute('tabindex', '-1');
  });

  test('are muted inside an inactive group and get their own tab indices back when it is entered', () => {
    const { getByRole } = renderSliderAndSegments(true);
    expect(getByRole('slider', { name: 'Size' })).toHaveAttribute('tabindex', '-1');
    expect(getByRole('button', { name: 'A' })).toHaveAttribute('tabindex', '-1');

    fireEvent.keyDown(getByRole('group', { name: 'Settings' }), { key: 'Enter' });
    expect(getByRole('slider', { name: 'Size' })).toHaveAttribute('tabindex', '0');
    expect(getByRole('button', { name: 'A' })).toHaveAttribute('tabindex', '0');
    expect(getByRole('button', { name: 'B' })).toHaveAttribute('tabindex', '-1');
  });
});
