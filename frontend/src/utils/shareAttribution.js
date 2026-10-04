// Share attribution: tags outgoing share links with ref/UTM params and remembers
// them when someone lands via one, so signups and event joins can be credited
// to the share that brought them.

export const ATTRIBUTION_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'ref']
export const ATTRIBUTION_STORAGE_KEY = 'outmeets_attribution'
export const ATTRIBUTION_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 days

/**
 * Adds ref/UTM params to a share URL. Existing query params are kept.
 * @param {string} url absolute URL being shared
 * @param {object} opts
 * @param {string} opts.source  share channel: 'whatsapp' | 'email' | 'copy_link' | 'embed'
 * @param {string} [opts.medium] defaults to 'share'
 * @param {string} [opts.type]  'event' | 'group' → utm_campaign `${type}_share`
 * @param {string|number} [opts.itemId] event or group id → utm_content
 * @param {string|number} [opts.ref] id of the user sharing
 */
export function buildShareUrl(url, { source, medium = 'share', type, itemId, ref } = {}) {
  if (!url) return url
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    return url
  }
  const params = {
    utm_source: source,
    utm_medium: medium,
    utm_campaign: type ? `${type}_${medium}` : undefined,
    utm_content: itemId != null ? String(itemId) : undefined,
    ref: ref != null ? String(ref) : undefined,
  }
  Object.entries(params).forEach(([key, value]) => {
    if (value) parsed.searchParams.set(key, value)
  })
  return parsed.toString()
}

/** Reads ref/UTM params from a query string. Returns null when none are present. */
export function parseAttribution(search) {
  const params = new URLSearchParams(search || '')
  const result = {}
  ATTRIBUTION_KEYS.forEach((key) => {
    const value = params.get(key)
    if (value) result[key] = value.slice(0, 100)
  })
  return Object.keys(result).length ? result : null
}

/**
 * Merges a newly landed attribution into stored state.
 * first touch is kept until it expires; last touch is always replaced.
 */
export function mergeAttribution(stored, landed, now = Date.now()) {
  const fresh = (touch) => touch && now - touch.at < ATTRIBUTION_TTL_MS ? touch : null
  const first = fresh(stored?.first)
  const last = fresh(stored?.last)
  if (!landed) return first || last ? { first, last } : null
  const touch = { ...landed, at: now }
  return { first: first || touch, last: touch }
}

/** Flattens stored attribution into Mixpanel event properties. */
export function attributionToProps(state, now = Date.now()) {
  const merged = mergeAttribution(state, null, now)
  if (!merged) return {}
  const props = {}
  ATTRIBUTION_KEYS.forEach((key) => {
    if (merged.last?.[key]) props[key] = merged.last[key]
    if (merged.first?.[key]) props[`initial_${key}`] = merged.first[key]
  })
  return props
}

function readStored() {
  try {
    return JSON.parse(localStorage.getItem(ATTRIBUTION_STORAGE_KEY))
  } catch {
    return null
  }
}

/** Call once on app load: stores ref/UTM params from the landing URL. */
export function captureAttribution(search = window.location.search) {
  const next = mergeAttribution(readStored(), parseAttribution(search))
  try {
    if (next) localStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(next))
    else localStorage.removeItem(ATTRIBUTION_STORAGE_KEY)
  } catch {
    // storage unavailable (private mode) — attribution is best effort
  }
}

/** Current attribution as event properties ({} when the visitor didn't arrive via a tagged link). */
export function getAttributionProps() {
  return attributionToProps(readStored())
}
