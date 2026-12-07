// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import runA11yTests from './run-a11y-tests';

// Link and header text in the info flashbar fall under 4.5:1 in One Theme (#295eff on #eaeffc, 4.4:1).
runA11yTests('one-theme', 'light', ['visual-contexts/flashbar']);
