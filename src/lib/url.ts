/**
 * Base-path helper so every route link, audio clip, and 3D asset works seamlessly
 * both at root (`/`) in local dev and under `/meend-studio/` on GitHub Pages.
 */
const RAW_BASE = import.meta.env.BASE_URL || '/';
export const BASE_PATH = RAW_BASE.endsWith('/') ? RAW_BASE.slice(0, -1) : RAW_BASE;

export function withBase(path: string): string {
  if (!path) return `${BASE_PATH}/`;
  if (/^(https?:|mailto:|tel:|data:|#)/.test(path)) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${BASE_PATH}${normalized}`;
}

export function stripBase(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (!BASE_PATH) return clean;
  if (clean === BASE_PATH) return '/';
  if (clean.startsWith(`${BASE_PATH}/`)) return clean.slice(BASE_PATH.length) || '/';
  return clean;
}
