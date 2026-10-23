/**
 * Dev-only replacement for `react/jsx-dev-runtime` (aliased in vite.config.ts
 * when mode === "development"). why-did-you-render tracks components by
 * patching `React.createElement`, but Vite's automatic JSX transform emits
 * `jsxDEV()` calls that bypass it. This shim routes every JSX element back
 * through the (patched) `React.createElement` so tracking actually works.
 * Production builds use the real runtime — this file is never bundled there.
 */
import React from "react";

export const Fragment = React.Fragment;

export function jsxDEV(
  type: React.ElementType,
  props: Record<string, unknown> | null,
  key?: React.Key,
): React.ReactElement {
  const { children, ...rest } = props ?? {};
  const config = key != null ? { ...rest, key } : rest;
  const kids = Array.isArray(children)
    ? children
    : children !== undefined
      ? [children]
      : [];
  return React.createElement(type, config, ...kids);
}
