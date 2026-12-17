// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';

export default class StrictModeWrapper extends React.Component<{ pageId?: string; children: React.ReactNode }> {
  render() {
    const { pageId, children } = this.props;

    // Skipping code editor because react-resizable (a dependency of it) produces errors in React StrictMode.
    // See https://github.com/react-grid-layout/react-resizable/issues/161
    if (pageId && pageId.indexOf('code-editor') !== -1) {
      return children;
    }
    // The wizard funnel integration tests assert the exact sequence of funnel events. In React 18+, StrictMode
    // re-runs the layout effects of every newly mounted wizard step (cleanup, then setup). That emits an extra
    // funnelStepComplete and funnelStepStart per step, in development builds only.
    if (pageId && pageId.indexOf('funnel-analytics/static-multi-page-flow') !== -1) {
      return children;
    }
    return <React.StrictMode>{children}</React.StrictMode>;
  }
}
