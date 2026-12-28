// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { TestSuite } from '../types';

const suite: TestSuite = {
  description: 'Carousel',
  componentName: 'carousel',
  tests: [
    {
      description: 'permutations',
      path: 'carousel/permutations',
      screenshotType: 'permutations',
    },
    {
      description: 'simple',
      path: 'carousel/simple',
      screenshotType: 'screenshotArea',
    },
  ],
};

export default suite;
