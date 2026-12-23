// VitePress 1.6.4's page outline moves its marker from a scroll listener's timer and from an animation
// frame, and cancels neither when it leaves the page. Going back from a guide to the home, whose layout
// has no outline, the pending call finds Vue's template refs emptied and throws "Cannot read properties
// of null (reading 'style')". These are the two guards VitePress added on its main branch
// (vuejs/vitepress@357b072a, first in 2.0.0-alpha.21), and no 1.x release has them.
//
// Remove this file, its test and its line in config.ts once VitePress is on a stable version with that
// commit. An upgrade can't leave it behind unnoticed: each guard must find 1.6.4's unguarded line exactly
// once, and the build must have met the module, or the build fails.

const MODULE = /\/vitepress\/dist\/client\/theme-default\/composables\/outline\.js$/

const GUARDS = [
  // The outline of the page left behind, with the next page's headings already listed.
  ['container.value.querySelector(', 'container.value?.querySelector('],
  ["else {\n            marker.value.style.top = '33px';", "else if (marker.value) {\n            marker.value.style.top = '33px';"],
] as const

const CHECK = 'Check whether VitePress now guards the outline marker itself, then remove or update docs/.vitepress/tools/outline-marker-patch.ts.'

export function guardOutlineMarker(code: string): string {
  return GUARDS.reduce((patched, [unguarded, guarded]) => {
    if (patched.split(unguarded).length !== 2) {
      throw new Error(`VitePress's outline.js no longer holds this line exactly once: ${unguarded}\n${CHECK}`)
    }
    return patched.replace(unguarded, guarded)
  }, code)
}

/** The part of Vite's plugin context that the plugin below uses. */
type Context = { readonly environment: { readonly name: string } }

export function outlineMarkerPatch() {
  // The browser's and the server's bundle are built side by side by this one plugin.
  const patched = new Set<string>()
  return {
    name: 'outline-marker-patch',
    transform(this: Context, code: string, id: string) {
      if (!MODULE.test(id.replace(/\?.*$/, ''))) return
      patched.add(this.environment.name)
      return { code: guardOutlineMarker(code), map: null }
    },
    generateBundle(this: Context): void {
      if (!patched.has(this.environment.name)) {
        throw new Error(`The ${this.environment.name} build never met VitePress's theme-default/composables/outline.js. ${CHECK}`)
      }
    },
  }
}
