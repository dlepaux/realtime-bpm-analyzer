// Tells when an element is first at least half on screen, once. An IntersectionObserver reports
// the crossing, so nothing polls, and it is dropped after the first sighting.
// Pure apart from the observer it is handed, so node --test runs it with a stand-in.

export const SEEN_RATIO = 0.5

type Entry = { readonly isIntersecting: boolean; readonly intersectionRatio: number }
type ObserverLike = { observe(target: Element): void; disconnect(): void }
export type MakeObserver = (callback: (entries: readonly Entry[]) => void, options: { threshold: number }) => ObserverLike

const browserObserver: MakeObserver | null = typeof IntersectionObserver === 'undefined'
  ? null
  : (callback, options) => new IntersectionObserver(callback, options)

/** Calls `onSeen` once, when `target` is first half visible. Returns the stop for an unmount. */
export function watchFirstSeen(target: Element, onSeen: () => void, makeObserver: MakeObserver | null = browserObserver): () => void {
  if (!makeObserver) return () => {}
  let stopped = false
  const observer = makeObserver((entries) => {
    const inView = entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= SEEN_RATIO)
    if (!inView || stopped) return
    stop()
    onSeen()
  }, { threshold: SEEN_RATIO })
  function stop() {
    if (stopped) return
    stopped = true
    observer.disconnect()
  }
  observer.observe(target)
  return stop
}
