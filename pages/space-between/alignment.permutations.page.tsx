// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

import Button from '~components/button';
import Container from '~components/container';
import Header from '~components/header';
import SpaceBetween, { SpaceBetweenProps } from '~components/space-between';

import createPermutations from '../utils/permutations';
import PermutationsView from '../utils/permutations-view';
import ScreenshotArea from '../utils/screenshot-area';

import styles from './styles.scss';

const size = 'm';

// An array, because React 16 to 18 flatten fragments into separate children and React 19 does not
const ExampleChildren = [
  <div key="heading" className={styles['border-box-inner']}>
    <h2>Heading</h2>
  </div>,
  <div key="paragraph" className={styles['border-box-inner']}>
    <p>Paragraph</p>
  </div>,
  <div key="button" className={styles['border-box-inner']}>
    <Button>Button</Button>
  </div>,
];

const NestedExample = createPermutations([
  {
    direction: ['vertical', 'horizontal'] as SpaceBetweenProps.Direction[],
    alignItems: [undefined, 'center'] as SpaceBetweenProps.AlignItems[],
  },
]).map(({ direction, alignItems }) => (
  <div className={styles['border-box-outer']} key={`direction-${direction}-alignment-${alignItems || 'default'}`}>
    <h3>
      Direction: {direction}, alignment: {alignItems || 'default'}
    </h3>
    <SpaceBetween size={size} direction={direction} alignItems={alignItems}>
      {ExampleChildren}
    </SpaceBetween>
  </div>
));

const permutations = createPermutations<Pick<SpaceBetweenProps, 'direction' | 'alignItems' | 'children'>>([
  {
    children: [ExampleChildren, NestedExample],
    direction: ['vertical', 'horizontal'],
    alignItems: [undefined, 'center', 'start', 'end'],
  },
]);

export default function SpaceBetweenPermutations() {
  return (
    <>
      <h1>SpaceBetween - alignment</h1>
      <ScreenshotArea disableAnimations={true}>
        <PermutationsView
          permutations={permutations}
          render={permutation => (
            <Container
              header={
                <Header>
                  Direction: {permutation.direction}, alignment: {permutation.alignItems || 'default'}
                </Header>
              }
            >
              <SpaceBetween {...permutation} size={size} />
            </Container>
          )}
        />
      </ScreenshotArea>
    </>
  );
}
