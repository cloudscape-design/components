// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { expandMotionDictionary } from '../utils/index.js';
import { StyleDictionary } from '../utils/interfaces.js';
import { getStableKeyframe } from '../utils/token-versions.js';

const tokens: StyleDictionary.MotionDictionary = {
  motionDurationExtraFast: { default: '45ms', disabled: '0ms' },
  motionDurationExtraSlow: { default: '270ms', disabled: '0ms' },
  motionDurationFast: { default: '90ms', disabled: '0ms' },
  motionDurationModerate: { default: '135ms', disabled: '0ms' },
  motionDurationRefreshOnlyAmbient: { default: '2000ms', disabled: '0ms' },
  motionDurationRefreshOnlyFast: { default: '115ms', disabled: '0ms' },
  motionDurationRefreshOnlyMedium: { default: '165ms', disabled: '0ms' },
  motionDurationRefreshOnlySlow: { default: '250ms', disabled: '0ms' },
  motionDurationAvatarGenAiGradient: { default: '3600ms', disabled: '0ms' },
  motionDurationAvatarLoadingDots: { default: '1200ms', disabled: '0ms' },
  motionDurationRotate180: '{motionDurationModerate}',
  motionDurationRotate90: '{motionDurationModerate}',
  motionDurationShowPaced: '{motionDurationSlow}',
  motionDurationShowQuick: '{motionDurationModerate}',
  motionDurationSlow: { default: '180ms', disabled: '0ms' },
  motionDurationTransitionQuick: '{motionDurationFast}',
  motionDurationTransitionShowPaced: '{motionDurationSlow}',
  motionDurationTransitionShowQuick: '{motionDurationFast}',

  motionEasingEaseOutQuart: 'cubic-bezier(0.165, 0.84, 0.44, 1)',
  motionEasingRefreshOnlyA: 'cubic-bezier(0, 0, 0, 1)',
  motionEasingRefreshOnlyB: 'cubic-bezier(1, 0, 0.83, 1)',
  motionEasingRefreshOnlyC: 'cubic-bezier(0.84, 0, 0.16, 1)',
  motionEasingRefreshOnlyD: 'cubic-bezier(0.33, 0, 0.67, 1)',
  motionEasingAvatarGenAiGradient: 'cubic-bezier(0.7, 0, 0.3, 1)',
  motionEasingRotate180: '{motionEasingEaseOutQuart}',
  motionEasingRotate90: '{motionEasingEaseOutQuart}',
  motionEasingShowPaced: 'ease-out',
  motionEasingShowQuick: 'ease-out',
  motionEasingTransitionQuick: 'linear',
  motionEasingTransitionShowPaced: 'ease-out',
  motionEasingTransitionShowQuick: 'linear',

  motionEasingResponsive: '{motionEasingRefreshOnlyA}',
  motionEasingSticky: '{motionEasingRefreshOnlyB}',
  motionEasingExpressive: '{motionEasingRefreshOnlyC}',

  motionDurationResponsive: '{motionDurationRefreshOnlyFast}',
  motionDurationExpressive: '{motionDurationRefreshOnlyMedium}',
  motionDurationComplex: '{motionDurationRefreshOnlySlow}',

  motionDurationCarouselTransition: { default: '450ms', disabled: '0ms' },
  motionDurationTooltipEnter: '{motionDurationRefreshOnlyFast}',
  motionEasingTooltipEnter: '{motionEasingRefreshOnlyA}',

  // Keep existing VR motion in expandable section
  motionDurationExpandableContentEnter: '{motionDurationShowPaced}',
  motionEasingExpandableContentEnter: '{motionEasingShowPaced}',

  motionDurationSideNavigationContentEnterFade: { default: '0ms', disabled: '0ms' },
  motionDurationSideNavigationContentExit: { default: '0ms', disabled: '0ms' },
  motionDurationSideNavigationContentExitFade: { default: '0ms', disabled: '0ms' },
  motionEasingSideNavigationContentExit: '{motionEasingShowQuick}',

  motionKeyframesFadeIn: getStableKeyframe('awsui-fade-in'),
  motionKeyframesFadeOut: getStableKeyframe('awsui-fade-out'),
  motionKeyframesStatusIconError: getStableKeyframe('awsui-status-icon-error'),
  motionKeyframesScalePopup: getStableKeyframe('awsui-scale-popup'),
};

const expandedTokens: StyleDictionary.ExpandedMotionScopeDictionary = expandMotionDictionary(tokens);

export { expandedTokens as tokens };
export const mode: StyleDictionary.ModeIdentifier = 'motion';
