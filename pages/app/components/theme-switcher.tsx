// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useContext } from 'react';

import { Density, Mode } from '@cloudscape-design/global-styles';

import { ALWAYS_VISUAL_REFRESH, INCLUDE_ONE_THEME } from '~components/internal/environment';
import ButtonDropdown, { ButtonDropdownProps } from '~components/button-dropdown';
import SpaceBetween from '~components/space-between';

import AppContext, { Theme } from '../app-context';

export default function ThemeSwitcher() {
  const { urlParams, setUrlParams } = useContext(AppContext);

  function activateTheme(theme: 'visualRefresh' | 'oneTheme' | 'classic') {
    setUrlParams({
      visualRefresh: theme === 'visualRefresh',
      theme: theme === 'oneTheme' ? Theme.OneTheme : Theme.Default,
    });
    window.location.reload();
  }

  const vrSwitchProps: React.InputHTMLAttributes<HTMLInputElement> = {
    id: 'visual-refresh-toggle',
    type: 'checkbox',
  };

  if (ALWAYS_VISUAL_REFRESH) {
    vrSwitchProps.checked = true;
    vrSwitchProps.readOnly = true;
  } else {
    vrSwitchProps.checked = urlParams.visualRefresh && urlParams.theme !== Theme.OneTheme;
    vrSwitchProps.onChange = event => activateTheme(event.target.checked ? 'visualRefresh' : 'classic');
  }

  const preferences: ButtonDropdownProps.Items = [
    {
      id: 'appearance',
      text: 'Appearance',
      items: [
        { id: 'mode-light', text: 'Light', itemType: 'checkbox', checked: urlParams.mode !== Mode.Dark },
        { id: 'mode-dark', text: 'Dark', itemType: 'checkbox', checked: urlParams.mode === Mode.Dark },
      ],
    },
    {
      id: 'directionality',
      text: 'Directionality',
      items: [
        { id: 'direction-ltr', text: 'Left-to-right', itemType: 'checkbox', checked: urlParams.direction !== 'rtl' },
        { id: 'direction-rtl', text: 'Right-to-left', itemType: 'checkbox', checked: urlParams.direction === 'rtl' },
      ],
    },
    {
      id: 'density',
      text: 'Density',
      items: [
        {
          id: 'density-comfortable',
          text: 'Comfortable',
          itemType: 'checkbox',
          checked: urlParams.density !== Density.Compact,
        },
        { id: 'density-compact', text: 'Compact', itemType: 'checkbox', checked: urlParams.density === Density.Compact },
      ],
    },
  ];

  // Each group behaves like a radio set: selecting an option sets its value, so the active
  // option can't be toggled off into an invalid state.
  function selectPreference(id: string) {
    switch (id) {
      case 'mode-light':
        return setUrlParams({ mode: Mode.Light });
      case 'mode-dark':
        return setUrlParams({ mode: Mode.Dark });
      case 'direction-ltr':
        return setUrlParams({ direction: 'ltr' });
      case 'direction-rtl':
        return setUrlParams({ direction: 'rtl' });
      case 'density-comfortable':
        return setUrlParams({ density: Density.Comfortable });
      case 'density-compact':
        return setUrlParams({ density: Density.Compact });
    }
  }

  return (
    <SpaceBetween direction="horizontal" size="xs" alignItems="center">
      <ButtonDropdown
        id="preferences"
        items={preferences}
        ariaLabel="Preferences"
        onItemClick={event => selectPreference(event.detail.id)}
      >
        Preferences
      </ButtonDropdown>
      <label>
        <input {...vrSwitchProps} />
        Visual refresh
      </label>
      {INCLUDE_ONE_THEME && (
        <label>
          <input
            id="one-theme-toggle"
            type="checkbox"
            checked={urlParams.theme === Theme.OneTheme}
            onChange={event => activateTheme(event.target.checked ? 'oneTheme' : 'classic')}
          />
          One theme
        </label>
      )}
      <label>
        <input
          id="disabled-motion-toggle"
          type="checkbox"
          checked={urlParams.motionDisabled}
          onChange={event => setUrlParams({ motionDisabled: event.target.checked })}
        />
        Disable motion
      </label>
    </SpaceBetween>
  );
}
