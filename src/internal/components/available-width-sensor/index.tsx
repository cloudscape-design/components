// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

import styles from './styles.css.js';

/**
 * A hidden element that has the width of the padding box of the closest positioned ancestor, which is the width
 * available for a component that adapts to it. The width does not depend on the content of the component, so it works
 * inside parents that are as wide as their content, such as a space between.
 *
 * Render it where no element between it and that ancestor is positioned: not inside the root of a dropdown, and not
 * inside a form field around a component in a parent that is as wide as its content.
 * Without a positioned ancestor the width is the one of the viewport.
 *
 * Use it with `useFitsInline`.
 */
export default React.forwardRef<HTMLDivElement>(function AvailableWidthSensor(_props, ref) {
  return <div ref={ref} className={styles.sensor} aria-hidden="true" />;
});
