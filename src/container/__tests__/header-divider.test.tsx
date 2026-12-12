// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { render } from '@testing-library/react';

import Container, { ContainerProps } from '../../../lib/components/container';
import Header from '../../../lib/components/header';
import { useVisualRefresh } from '../../../lib/components/internal/hooks/use-visual-mode';
import createWrapper from '../../../lib/components/test-utils/dom';

import styles from '../../../lib/components/container/styles.css.js';
import headerStyles from '../../../lib/components/header/styles.css.js';

jest.mock('../../../lib/components/internal/hooks/use-visual-mode', () => ({
  ...jest.requireActual('../../../lib/components/internal/hooks/use-visual-mode'),
  useVisualRefresh: jest.fn().mockReturnValue(true),
}));

const dividerClass = styles['header-divider'];

afterEach(() => {
  jest.mocked(useVisualRefresh).mockReturnValue(true);
});

test('adds the divider to the header', () => {
  const wrapper = renderContainer({ showHeaderDivider: true });
  expect(wrapper.findHeader()!.getElement()).toHaveClass(dividerClass);
});

test.each([undefined, false])('does not add the divider when showHeaderDivider is %s', showHeaderDivider => {
  const wrapper = renderContainer({ showHeaderDivider });
  expect(wrapper.findHeader()!.getElement()).not.toHaveClass(dividerClass);
});

test('does not add the divider in classic', () => {
  jest.mocked(useVisualRefresh).mockReturnValue(false);
  const wrapper = renderContainer({ showHeaderDivider: true });
  expect(wrapper.findHeader()!.getElement()).not.toHaveClass(dividerClass);
});

test('does not render the showHeaderDivider prop as a DOM attribute', () => {
  expect(renderContainer({ showHeaderDivider: true }).getElement()).not.toHaveAttribute('showheaderdivider');
});

describe('balances the header title without actions beside it', () => {
  const balancedClass = headerStyles['root-balanced'];
  const findHeaderRoot = (wrapper: ReturnType<typeof renderContainer>) =>
    createWrapper(wrapper.findHeader()!.getElement()).findHeader()!.getElement();

  test('above a divider', () => {
    const wrapper = renderContainer({ showHeaderDivider: true, header: <Header>Header</Header> });
    expect(findHeaderRoot(wrapper)).toHaveClass(balancedClass);
  });

  test('with a description beside actions', () => {
    const wrapper = renderContainer({
      showHeaderDivider: true,
      header: (
        <Header description="Description" actions="Actions">
          Header
        </Header>
      ),
    });
    expect(findHeaderRoot(wrapper)).toHaveClass(balancedClass);
  });

  test('not with actions and no description', () => {
    const wrapper = renderContainer({ showHeaderDivider: true, header: <Header actions="Actions">Header</Header> });
    expect(findHeaderRoot(wrapper)).not.toHaveClass(balancedClass);
  });

  test('not without a divider', () => {
    const wrapper = renderContainer({ header: <Header>Header</Header> });
    expect(findHeaderRoot(wrapper)).not.toHaveClass(balancedClass);
  });
});

function renderContainer(props: ContainerProps) {
  const { container } = render(
    <Container header="Header" {...props}>
      Content
    </Container>
  );
  return createWrapper(container).findContainer()!;
}
