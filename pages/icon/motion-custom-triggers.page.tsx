// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

import { Box, Icon, IconProps, Link, SpaceBetween } from '~components';

import { SimplePage } from '../app/templates';

import styles from './motion-custom-triggers.scss';

const icons: IconProps.Name[] = ['settings', 'thumbs-up', 'heart', 'copy', 'notification', 'download'];

const target = { 'data-awsui-motion-target': '' };

export default function IconMotionCustomTriggersPage() {
  return (
    <SimplePage title="Icon motion: custom triggers" screenshotArea={{}}>
      <Box variant="h2">Custom button as trigger and target</Box>
      <SpaceBetween direction="horizontal" size="s">
        {icons.map(name => (
          <button key={name} className={styles.tile} data-awsui-motion-trigger="hover" {...target}>
            <Icon name={name} />
            {name}
          </button>
        ))}
        <button className={styles.tile} data-awsui-motion-trigger="hover" aria-disabled="true" {...target}>
          <Icon name="settings" />
          Disabled
        </button>
      </SpaceBetween>

      <Box variant="h2">Region with a delegated focus trigger and a single target</Box>
      <div className={styles.region} data-awsui-motion-trigger="hover delegated-focus">
        <Icon name="settings" size="medium" nativeAttributes={target} />
        <SpaceBetween size="xxs">
          <Link href="#">Instance settings</Link>
          <Box variant="small">
            This icon is outside the target and stays still: <Icon name="heart" />
          </Box>
        </SpaceBetween>
      </div>

      <Box variant="h2">List rows</Box>
      <ul className={styles.list}>
        {icons.map(name => (
          <li key={name} className={styles.row} data-awsui-motion-trigger="hover">
            <Icon name={name} nativeAttributes={target} />
            {name}
          </li>
        ))}
      </ul>
    </SimplePage>
  );
}
