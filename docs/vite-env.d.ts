// Local ambient declarations for `import.meta.env`.
// VitePress bundles Vite internally (nested in node_modules/vitepress/node_modules/vite),
// so `/// <reference types="vite/client" />` is not resolvable from the docs package
// root. We declare only the fields our code actually uses.
//
// NOTE: `interface` (not `type`) is required — TypeScript only merges ambient
// declarations for global types like ImportMeta via interface declaration
// merging. Using `type` would shadow the global instead of augmenting it.

interface ImportMetaEnv {
  readonly DEV: boolean
  readonly PROD: boolean
  readonly SSR: boolean
  readonly MODE: string
  readonly BASE_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

// CSS side-effect imports (e.g. `import './custom.css'`).
declare module '*.css' {
  const content: string
  export default content
}

// Build-time constants injected via `vite.define` in `.vitepress/config.ts`.
// `__GITHUB_STAR_COUNT__` is the repo's stargazer count fetched once at build
// start. It is `null` when the GitHub API call failed (rate limit, offline CI,
// network blip) — components MUST handle the null case and degrade gracefully.
declare const __GITHUB_STAR_COUNT__: number | null
// The house ad's test in this build (tools/house-ad-pick.ts), or `off` while the switch is off.
declare const __HOUSE_AD_VARIANT__: 'draw' | 'a' | 'b' | 'off'

// A stylesheet as a string, for the demo's later pages (extension-scenes-styles.ts).
declare module '*.css?inline' {
  const css: string
  export default css
}

// A house ad box's fetched markup as a string (HouseAd.vue).
declare module '*.html?raw' {
  const html: string
  export default html
}
