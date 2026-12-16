// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

// Bundling One Theme as a secondary theme adds its CSS to the widget bundle, so that build has its own budget.
const INCLUDE_ONE_THEME = process.env.INCLUDE_ONE_THEME === 'true';

module.exports = [
  {
    path: 'lib/components/internal/plugins/index.js',
    brotli: false,
    limit: '15 kB',
  },
  {
    path: 'lib/components/internal/widget-exports.js',
    brotli: false,
    limit: INCLUDE_ONE_THEME ? '1800 kB' : '1480.3 kB',
    ignore: 'react-dom',
  },
];
