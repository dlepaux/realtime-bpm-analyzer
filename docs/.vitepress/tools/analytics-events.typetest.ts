// Compile-time checks of track()'s typing, run by the docs typecheck (vue-tsc). Never
// imported: each @ts-expect-error fails the typecheck if the line it guards starts compiling.
import { track } from '../composables/useAnalytics'

export function typeChecks(): void {
  track('github_star_clicked', { variant: 'block', placement: 'getting_started_end' })
  // @ts-expect-error a required param is missing
  track('github_star_clicked', { variant: 'block' })
  // @ts-expect-error a value outside the enum
  track('github_star_clicked', { variant: 'round', placement: 'getting_started_end' })
  // @ts-expect-error a param the event doesn't declare
  track('github_star_clicked', { variant: 'block', placement: 'getting_started_end', creative: '200x200' })
  // @ts-expect-error a name outside the catalogue
  track('bpm_something_new', {})
}
