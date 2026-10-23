/// <reference types="@welldone-software/why-did-you-render" />
import React from "react";

/**
 * why-did-you-render — dev-only render audit. Imported first in main.tsx so it
 * can patch React before the app renders. Logs components that re-render with
 * identical props/state (wasted renders) to the console. Never runs in prod.
 *
 * Vite's automatic JSX runtime (`react/jsx-dev-runtime`) never calls
 * `React.createElement`, which is the function WDYR patches — so without the
 * jsxDEV bridge below, tracking silently no-ops.
 */
if (import.meta.env.DEV) {
  const whyDidYouRender = (
    await import("@welldone-software/why-did-you-render")
  ).default;
  whyDidYouRender(React, {
    // Only components explicitly flagged with `Component.whyDidYouRender = true`
    // (the app has no React.memo components for trackAllPureComponents to find).
    trackAllPureComponents: false,
    trackHooks: true,
    logOnDifferentValues: true,
  });

  // The jsxDEV bridge lives in src/wdyr-jsx-runtime.ts, aliased over
  // `react/jsx-dev-runtime` in vite.config.ts (dev only).
  // eslint-disable-next-line no-console
  console.debug("[wdyr] initialized");
}

export {};
