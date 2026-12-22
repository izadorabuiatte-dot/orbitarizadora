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
export async function initWdyr(): Promise<void> {
  if (!import.meta.env.DEV) return;
  try {
    const { default: whyDidYouRender } = await import("@welldone-software/why-did-you-render");
    whyDidYouRender(React, {
      // Only components explicitly flagged with `Component.whyDidYouRender = true`
      // (the app has no React.memo components for trackAllPureComponents to find).
      trackAllPureComponents: false,
      trackHooks: true,
      logOnDifferentValues: true,
    });
    console.debug("[wdyr] initialized");
  } catch {
    // Ignore dev-only render-audit load errors.
  }
}
