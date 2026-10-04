import { describe, it, expect } from 'vitest'
import {
  buildShareUrl,
  parseAttribution,
  mergeAttribution,
  attributionToProps,
  ATTRIBUTION_TTL_MS,
} from './shareAttribution'

describe('buildShareUrl', () => {
  it('adds UTM and ref params for a channel', () => {
    const url = new URL(buildShareUrl('https://outmeets.com/events/42', {
      source: 'whatsapp', type: 'event', itemId: 42, ref: 7,
    }))
    expect(url.pathname).toBe('/events/42')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      utm_source: 'whatsapp',
      utm_medium: 'share',
      utm_campaign: 'event_share',
      utm_content: '42',
      ref: '7',
    })
  })

  it('keeps existing params and omits ref when sharer is anonymous', () => {
    const url = new URL(buildShareUrl('https://outmeets.com/events/1?action=join', {
      source: 'embed', medium: 'embed', type: 'event', itemId: 1, ref: null,
    }))
    expect(url.searchParams.get('action')).toBe('join')
    expect(url.searchParams.get('utm_campaign')).toBe('event_embed')
    expect(url.searchParams.has('ref')).toBe(false)
  })

  it('returns input unchanged when it is not a valid URL', () => {
    expect(buildShareUrl('/relative', { source: 'email' })).toBe('/relative')
    expect(buildShareUrl(undefined, { source: 'email' })).toBeUndefined()
  })
})

describe('parseAttribution', () => {
  it('returns null without tracking params', () => {
    expect(parseAttribution('?action=join')).toBeNull()
    expect(parseAttribution('')).toBeNull()
  })

  it('picks only known keys', () => {
    expect(parseAttribution('?utm_source=email&ref=9&foo=bar')).toEqual({ utm_source: 'email', ref: '9' })
  })
})

describe('mergeAttribution', () => {
  const now = 1_000_000_000_000

  it('sets first and last on the first landing', () => {
    const state = mergeAttribution(null, { utm_source: 'whatsapp' }, now)
    expect(state.first).toEqual({ utm_source: 'whatsapp', at: now })
    expect(state.last).toEqual({ utm_source: 'whatsapp', at: now })
  })

  it('keeps first touch and replaces last touch', () => {
    const stored = mergeAttribution(null, { utm_source: 'whatsapp' }, now)
    const state = mergeAttribution(stored, { utm_source: 'email' }, now + 1000)
    expect(state.first.utm_source).toBe('whatsapp')
    expect(state.last.utm_source).toBe('email')
  })

  it('drops touches older than the TTL', () => {
    const stored = mergeAttribution(null, { utm_source: 'whatsapp' }, now)
    expect(mergeAttribution(stored, null, now + ATTRIBUTION_TTL_MS + 1)).toBeNull()
    const state = mergeAttribution(stored, { utm_source: 'email' }, now + ATTRIBUTION_TTL_MS + 1)
    expect(state.first.utm_source).toBe('email')
  })
})

describe('attributionToProps', () => {
  it('flattens last touch and prefixes first touch', () => {
    const now = 1_000_000_000_000
    let state = mergeAttribution(null, { utm_source: 'whatsapp', ref: '7' }, now)
    state = mergeAttribution(state, { utm_source: 'copy_link' }, now)
    expect(attributionToProps(state, now)).toEqual({
      utm_source: 'copy_link',
      initial_utm_source: 'whatsapp',
      initial_ref: '7',
    })
  })

  it('is empty without attribution', () => {
    expect(attributionToProps(null)).toEqual({})
  })
})
