// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { getAllComponents, requireComponent } from '../utils';

// Only I18nProvider needs intl-messageformat. A single import from a shared module adds it to most component bundles.
jest.mock('intl-messageformat', () => {
  throw new Error('intl-messageformat must only be loaded by I18nProvider.');
});

// Modules left in the cache by one component would hide the import from the next one.
beforeEach(() => {
  jest.resetModules();
});

test.each(getAllComponents())('%s does not load intl-messageformat', componentName => {
  expect(() => requireComponent(componentName)).not.toThrow();
});

test('I18nProvider loads intl-messageformat', () => {
  expect(() => requireComponent('i18n')).toThrow('intl-messageformat must only be loaded');
});
