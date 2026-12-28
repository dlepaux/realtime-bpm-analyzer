// What track() does to an event before it leaves: checks it against the catalogue and
// returns only what the catalogue declares. Types catch most mistakes at build time; this catches
// the rest at run time (a call the types can't see). In dev the problems throw, in production they
// are fixed and sent, so a drift shows in reports as `invalid` rather than as silence.
// Pure, so node --test runs it.

import { EVENTS, INVALID, PARAMS, type EventName, type ParamName } from './analytics-events.ts'

export type EventParams = Record<string, string>

export type GateResult = {
  /** Declared params only, each one of its listed values or `invalid`. */
  readonly params: EventParams
  /** One line per contract violation found, empty when the event is clean. */
  readonly problems: readonly string[]
}

export function isEventName(name: string): name is EventName {
  return Object.hasOwn(EVENTS, name)
}

/** The event's params as the catalogue allows them, and every problem found on the way. */
export function gateEvent(event: string, raw: Readonly<Record<string, unknown>>): GateResult {
  if (!isEventName(event)) return { params: {}, problems: [`${event}: not in the catalogue`] }
  const declared: readonly ParamName[] = EVENTS[event]
  const params: EventParams = {}
  const problems = Object.keys(raw)
    .filter((key) => !(declared as readonly string[]).includes(key))
    .map((key) => `${event}.${key}: not declared for this event, dropped`)

  for (const key of declared) {
    const value = raw[key]
    if (value === undefined) {
      problems.push(`${event}.${key}: required, missing`)
      continue
    }
    const known = (PARAMS[key] as readonly unknown[]).includes(value)
    if (!known) problems.push(`${event}.${key}: ${JSON.stringify(value)} is not one of its values`)
    params[key] = known ? String(value) : INVALID
  }
  return { params, problems }
}
