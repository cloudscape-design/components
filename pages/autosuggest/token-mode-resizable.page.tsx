// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useState } from 'react';

import { Autosuggest, AutosuggestProps, Box, FormField, RadioGroup, SpaceBetween } from '~components';

import { useAppContext } from '../app/app-context';
import { SimplePage } from '../app/templates';

const initialTokens: AutosuggestProps.Token[] = ['us-east-1', 'eu-west-1', 'ap-southeast-1', 'ca-central-1'].map(
  value => ({ value })
);

export default function AutosuggestTokenModeResizablePage() {
  const { urlParams, setUrlParams } = useAppContext<'containerWidth'>();
  const containerWidth = Number(urlParams.containerWidth) || 1000;
  const [value, setValue] = useState('');
  const [tokens, setTokens] = useState(initialTokens);

  return (
    <SimplePage
      title="Autosuggest token mode in a resizable container"
      subtitle="The tokens that do not fit collapse into the overflow trigger, and show again when the container grows. The autosuggest is as wide as its content, not as wide as the container."
      settings={
        <FormField label="Container width">
          <RadioGroup
            data-testid="width-radio"
            value={String(containerWidth)}
            onChange={({ detail }) => setUrlParams({ containerWidth: detail.value })}
            items={[
              { value: '500', label: '500px' },
              { value: '1000', label: '1000px' },
            ]}
          />
        </FormField>
      }
    >
      <div
        style={{
          inlineSize: containerWidth,
          overflow: 'hidden',
          resize: 'horizontal',
          border: '2px dashed #7d8998',
          padding: 8,
        }}
      >
        <SpaceBetween direction="horizontal" size="s">
          <div data-testid="interactive-demo">
            <Autosuggest
              value={value}
              onChange={({ detail }) => {
                setValue(detail.value);
                if (detail.tokens !== undefined) {
                  setTokens([...detail.tokens]);
                }
              }}
              tokens={tokens}
              i18nStrings={{
                enteredTextLabel: v => `Add "${v}"`,
                tokenOverflowAriaLabel: count => `${count} more regions`,
                tokenDismissLabel: v => `Remove ${v}`,
              }}
              options={[]}
              expandToViewport={true}
              ariaLabel="Regions"
              placeholder="Search or add a region"
              empty="No options"
            />
          </div>
          <Box variant="p">Sibling content</Box>
        </SpaceBetween>
      </div>
    </SimplePage>
  );
}
