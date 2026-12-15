// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { lazy, Suspense, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

import { RENDER_PAGE_AFTER_LOAD } from '~mount';

import pagesContext from '../pages-context';
import ErrorBoundary from './error-boundary';

const pagesComponents: Record<string, ReturnType<typeof lazy>> = {};

function LazyPageView({ pageId }: { pageId: string }) {
  if (!pagesComponents[pageId]) {
    pagesComponents[pageId] = lazy(() => pagesContext(`./${pageId}.page.tsx`));
  }
  const Page = pagesComponents[pageId];
  return (
    <ErrorBoundary key={pageId}>
      <Suspense fallback={<span>Loading...</span>}>
        <Page />
      </Suspense>
    </ErrorBoundary>
  );
}

interface LoadResult {
  pageId: string;
  Page?: React.ComponentType;
  error?: unknown;
}

function Loading() {
  return <span>Loading...</span>;
}

function LoadedPage({ result }: { result: LoadResult }) {
  if (!result.Page) {
    throw result.error;
  }
  return <result.Page />;
}

// Renders the page in the task that gets its chunk, like Suspense does in React 16. Suspense in React 18 and later
// renders in time slices and waits up to 300 ms after the fallback. See the mount implementations.
function LoadedPageView({ pageId }: { pageId: string }) {
  const [result, setResult] = useState<LoadResult>();

  useEffect(() => {
    let cancelled = false;
    const show = (next: LoadResult) => {
      if (!cancelled) {
        flushSync(() => setResult(next));
      }
    };
    // A page that does not exist throws instead of returning a promise: show that error like a failed chunk.
    Promise.resolve()
      .then(() => pagesContext(`./${pageId}.page.tsx`) as Promise<{ default: React.ComponentType }>)
      .then(
        module => show({ pageId, Page: module.default }),
        error => show({ pageId, error })
      );
    return () => {
      cancelled = true;
    };
  }, [pageId]);

  return (
    <ErrorBoundary key={pageId}>
      {result?.pageId === pageId ? <LoadedPage result={result} /> : <Loading />}
    </ErrorBoundary>
  );
}

export default function PageView({ pageId }: { pageId: string }) {
  return RENDER_PAGE_AFTER_LOAD ? <LoadedPageView pageId={pageId} /> : <LazyPageView pageId={pageId} />;
}
