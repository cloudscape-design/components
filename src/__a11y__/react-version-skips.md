# React-version-scoped test skips

Tests skipped for a specific React version because of a known issue in a component on that version. Remove an entry once the issue is fixed. The a11y page sweep has no React-version skips.

Where the skips live:

- jest integration tests: `isReact18OrNewer` / `reactVersion` from `src/__integ__/utils.ts`.

Run the suites for a version with `REACT_VERSION=<version> npx gulp test:integ` / `npx gulp test:a11y --reactVersion <version>`.
Verified on the dev pages in visual refresh (default) and with `theme=one-theme`.
