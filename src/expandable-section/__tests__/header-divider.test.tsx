// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { render } from '@testing-library/react';

import Button from '../../../lib/components/button';
import ExpandableSection, { ExpandableSectionProps } from '../../../lib/components/expandable-section';
import createWrapper from '../../../lib/components/test-utils/dom';

import containerStyles from '../../../lib/components/container/styles.css.js';
import styles from '../../../lib/components/expandable-section/styles.css.js';

jest.mock('../../../lib/components/internal/hooks/use-visual-mode', () => ({
  ...jest.requireActual('../../../lib/components/internal/hooks/use-visual-mode'),
  useVisualRefresh: jest.fn().mockReturnValue(true),
}));

describe.each<ExpandableSectionProps.Variant>(['default', 'inline'])('%s variant', variant => {
  test.each<[ExpandableSectionProps.ShowHeaderDivider | undefined, boolean, boolean, boolean]>([
    [undefined, true, false, true],
    [undefined, false, false, false],
    [undefined, false, true, true],
    ['auto', false, true, true],
    [true, true, false, true],
    [true, false, true, false],
    ['always', false, false, true],
    [false, true, false, false],
    [false, false, true, false],
  ])(
    'showHeaderDivider %s, expanded %s, with actions %s shows the divider: %s',
    (showHeaderDivider, expanded, actions, shown) => {
      const header = renderExpandableSection({
        variant,
        showHeaderDivider,
        expanded,
        headerActions: actions ? <Button>Action</Button> : undefined,
      });
      expect(header.classList.contains(styles['wrapper-divider'])).toBe(shown);
    }
  );
});

describe.each<ExpandableSectionProps.Variant>(['container', 'stacked'])('%s variant', variant => {
  test.each<[ExpandableSectionProps.ShowHeaderDivider | undefined, boolean, boolean, boolean]>([
    [undefined, true, false, false],
    ['auto', true, true, false],
    [true, true, false, true],
    [true, false, false, false],
    ['always', true, false, true],
    ['always', false, true, false],
    [false, true, false, false],
  ])(
    'showHeaderDivider %s, expanded %s, with actions %s shows the divider: %s',
    (showHeaderDivider, expanded, actions, shown) => {
      const header = renderExpandableSection({
        variant,
        showHeaderDivider,
        expanded,
        headerActions: actions ? <Button>Action</Button> : undefined,
      });
      expect(isContainerDividerShown(header)).toBe(shown);
    }
  );
});

test.each<ExpandableSectionProps.Variant>(['footer', 'navigation'])('the %s variant ignores the divider', variant => {
  const header = renderExpandableSection({ variant, showHeaderDivider: 'always', expanded: true });
  expect(header).not.toHaveClass(styles['wrapper-divider']);
  expect(isContainerDividerShown(header)).toBe(false);
});

test('does not render the showHeaderDivider prop as a DOM attribute', () => {
  const { container } = render(
    <ExpandableSection headerText="Header" showHeaderDivider="always">
      Content
    </ExpandableSection>
  );
  expect(createWrapper(container).findExpandableSection()!.getElement()).not.toHaveAttribute('showheaderdivider');
});

// The container draws the divider only while its content is shown.
function isContainerDividerShown(header: HTMLElement) {
  const containerHeader = header.closest(`.${containerStyles['header-divider']}`);
  return !!containerHeader && !containerHeader.classList.contains(containerStyles['with-hidden-content']);
}

function renderExpandableSection(props: ExpandableSectionProps) {
  const { container } = render(
    <ExpandableSection headerText="Header" onChange={() => {}} {...props}>
      Content
    </ExpandableSection>
  );
  return createWrapper(container).findExpandableSection()!.findHeader().getElement();
}
