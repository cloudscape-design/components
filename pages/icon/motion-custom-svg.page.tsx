// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

import { ActionCard, Box, Button, Icon, SpaceBetween } from '~components';

import { SimplePage } from '../app/templates';

import styles from './motion-custom-svg.scss';

const starSvg = (animated: boolean) => (
  <svg viewBox="0 0 16 16" focusable="false" aria-hidden="true" data-awsui-icon-animated={animated || undefined}>
    <path d="M8 1.5 9.9 5.6l4.4.5-3.3 3 .9 4.4L8 11.3l-3.9 2.2.9-4.4-3.3-3 4.4-.5L8 1.5Z" />
  </svg>
);

const bellSvg = (
  <svg viewBox="0 0 16 16" focusable="false" aria-hidden="true" className={styles.bell}>
    <path className={styles['bell-body']} d="M4 11V7a4 4 0 0 1 8 0v4l1 1.5H3L4 11Z" />
    <path className={styles['bell-clapper']} d="M6.5 14.5h3" />
  </svg>
);

const rocketSvg = (
  <svg viewBox="0 0 16 16" focusable="false" aria-hidden="true" className={styles.rocket}>
    <path d="M8 1.5c2 1.5 3 3.7 3 6.5l-1 3H6L5 8c0-2.8 1-5 3-6.5Z" />
    <path className={styles['rocket-flame']} d="M7 13v1.5M9 13v1.5" />
  </svg>
);

export default function IconMotionCustomSvgPage() {
  return (
    <SimplePage title="Icon motion: custom SVGs" screenshotArea={{}}>
      <Box variant="h2">Generic motion, opted in with data-awsui-icon-animated</Box>
      <SpaceBetween direction="horizontal" size="s">
        <Button iconSvg={starSvg(true)}>Opted in</Button>
        <Button iconSvg={starSvg(false)}>Not opted in</Button>
        <Button iconSvg={starSvg(true)} variant="icon" ariaLabel="Opted in icon button" />
        <Button iconSvg={starSvg(true)} disabled={true}>
          Disabled
        </Button>
      </SpaceBetween>

      <Box variant="h2">Custom motion, styled by the page</Box>
      <SpaceBetween direction="horizontal" size="s">
        <Button iconSvg={bellSvg}>Notifications</Button>
        <Button iconSvg={rocketSvg}>Launch</Button>
        <Button iconSvg={bellSvg} variant="icon" ariaLabel="Notifications icon button" />
      </SpaceBetween>
      <div className={styles.card}>
        <ActionCard
          header="Launch instance"
          description="Hover the card or focus it with the keyboard."
          icon={<Icon svg={rocketSvg} />}
          onClick={() => {}}
        />
      </div>
    </SimplePage>
  );
}
