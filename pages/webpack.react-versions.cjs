// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

// React versions the dev pages can be built and tested with. Versions other than 16 are installed under the npm aliases
// named here (see package.json). `mount` is the file in pages/app/mount that renders the pages.
const reactVersions = {
  16: { mount: 'react16.ts' },
  18: {
    mount: 'react18.ts',
    packages: { react: 'react18', reactDom: 'react-dom18' },
    types: { react: 'types-react18', reactDom: 'types-react-dom18' },
  },
  19: {
    mount: 'react18.ts',
    packages: { react: 'react19', reactDom: 'react-dom19' },
    types: { react: 'types-react19', reactDom: 'types-react-dom19' },
  },
};

function getReactVersion(version = process.env.REACT_VERSION || '16') {
  const config = reactVersions[version];
  if (!config) {
    throw new Error(`Unsupported REACT_VERSION "${version}". Supported: ${Object.keys(reactVersions).join(', ')}`);
  }
  return { version: String(version), ...config };
}

module.exports = { getReactVersion };
