import { randomInt } from 'node:crypto'

const API_URL = 'https://engine.hyperbeam.com/v0/vm'
const MAX_ACTIVE_ROOMS = 2
const roomSessions = new Map()
const json = (statusCode, body) => ({ statusCode, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify(body) })
const bodyOf = (event) => { try { return JSON.parse(event.body || '{}') } catch { return null } }
const requestHeaders = (event) => Object.fromEntries(Object.entries(event.headers || {}).map(([key, value]) => [key.toLowerCase(), value]))

function isSameSiteRequest(event) {
  const headers = requestHeaders(event)
  const source = headers.origin || headers.referer
  if (!source) return false

  try {
    const sourceUrl = new URL(source)
    if (!['http:', 'https:'].includes(sourceUrl.protocol)) return false
    const host = sourceUrl.host.toLowerCase()
    if (['localhost', '127.0.0.1'].includes(sourceUrl.hostname.toLowerCase())) return true
    const requestHost = String(headers['x-forwarded-host'] || headers.host || '').split(',')[0].trim().toLowerCase()
    return Boolean(requestHost) && host === requestHost
  } catch {
    return false
  }
}

async function readJson(response) {
  const text = await response.text()
  if (!text) return { data: {}, text: '' }
  try { return { data: JSON.parse(text), text } } catch { return { data: {}, text } }
}

function upstreamError(data, text, statusText) {
  const message = data && (data.error || data.message || data.detail)
  return String(message || text || statusText || 'Hyperbeam request failed')
}

async function getBlobStore() {
  try {
    const { getStore } = await import('@netlify/blobs')
    return getStore('watch-party-sessions')
  } catch (error) {
    if (error?.name !== 'MissingBlobsEnvironmentError') console.error('Could not access the room-session store.', error)
    return null
  }
}

async function readRoomSession(roomCode, store) {
  if (store) {
    try {
      const sessionId = await store.get(roomCode)
      if (sessionId) roomSessions.set(roomCode, sessionId)
      return sessionId || roomSessions.get(roomCode) || null
    } catch (error) {
      console.error('Could not read the room-session mapping.', error)
    }
  }
  return roomSessions.get(roomCode) || null
}

async function saveRoomSession(roomCode, sessionId, store) {
  roomSessions.set(roomCode, sessionId)
  if (!store) return
  try { await store.set(roomCode, sessionId) } catch (error) {
    console.error('Could not persist the room-session mapping.', error)
  }
}

async function deleteRoomSession(roomCode, store) {
  roomSessions.delete(roomCode)
  if (!store) return
  try { await store.delete(roomCode) } catch (error) {
    console.error('Could not remove a stale room-session mapping.', error)
  }
}

function sessionResponse(roomCode, data) {
  const session_id = data.session_id || data.id
  const embed_url = data.embed_url || data.url
  if (!session_id || !embed_url) return null
  return json(200, { roomCode, session_id, embed_url, admin_token: data.admin_token || null })
}

async function fetchSession(sessionId, headers) {
  const upstream = await fetch(`${API_URL}/${encodeURIComponent(sessionId)}`, { headers })
  const result = await readJson(upstream)
  if (!upstream.ok) return { status: upstream.status, data: result.data, text: result.text, statusText: upstream.statusText }
  return { status: upstream.status, data: result.data, text: result.text, statusText: upstream.statusText }
}

export const handler = async (event) => {
  const method = String(event.httpMethod || '').toUpperCase()
  if (!['POST', 'DELETE'].includes(method)) return json(405, { error: 'Method not allowed' })
  if (!isSameSiteRequest(event)) return json(403, { error: 'Requests must come from this site.' })

  const key = process.env.HB_API_KEY
  if (!key) return json(500, { error: 'The room is not configured yet.' })
  const body = bodyOf(event)
  if (!body) return json(400, { error: 'Request body must be valid JSON' })
  const headers = { authorization: `Bearer ${key}`, 'content-type': 'application/json' }

  try {
    if (method === 'POST') {
      const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
      const generated = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('')
      const rawCode = body.roomCode === undefined || body.roomCode === null || body.roomCode === '' ? generated : String(body.roomCode).toUpperCase().replace(/[^A-Z0-9]/g, '')
      if (rawCode.length < 4 || rawCode.length > 12) return json(400, { error: 'Room code must be 4–12 letters or numbers.' })
      const roomCode = rawCode
      const region = body.region === undefined ? 'AS' : body.region
      const ublock = body.ublock === undefined ? true : body.ublock
      if (!['AS', 'EU', 'NA'].includes(region)) return json(400, { error: 'Region must be AS, EU, or NA.' })
      if (typeof ublock !== 'boolean') return json(400, { error: 'ublock must be a boolean.' })

      const store = await getBlobStore()
      const mappedSessionId = await readRoomSession(roomCode, store)
      if (mappedSessionId) {
        const existing = await fetchSession(mappedSessionId, headers)
        if (existing.status === 200 && existing.data.termination_date == null) {
          const response = sessionResponse(roomCode, existing.data)
          if (response) return response
        } else if (![404, 410].includes(existing.status)) {
          return json(existing.status, { error: upstreamError(existing.data, existing.text, existing.statusText) })
        }
        await deleteRoomSession(roomCode, store)
      }

      const activeResponse = await fetch(API_URL, { method: 'GET', headers })
      const activeResult = await readJson(activeResponse)
      if (!activeResponse.ok) return json(activeResponse.status, { error: upstreamError(activeResult.data, activeResult.text, activeResponse.statusText) })
      const sessions = Array.isArray(activeResult.data.results)
        ? activeResult.data.results
        : Array.isArray(activeResult.data.sessions) ? activeResult.data.sessions : Array.isArray(activeResult.data) ? activeResult.data : null
      if (!sessions) return json(502, { error: 'Hyperbeam returned an invalid active-session list.' })
      const tag = `room-${roomCode}`
      const taggedSession = sessions.find((session) => session.tag === tag)
      if (taggedSession) {
        const taggedId = taggedSession.session_id || taggedSession.id
        const details = taggedSession.embed_url ? { status: 200, data: taggedSession } : taggedId ? await fetchSession(taggedId, headers) : null
        if (details?.status === 200) {
          const response = sessionResponse(roomCode, details.data)
          if (response) {
            await saveRoomSession(roomCode, details.data.session_id || details.data.id || taggedId, store)
            return response
          }
        } else if (details && details.status !== 404) {
          return json(details.status, { error: upstreamError(details.data, details.text, details.statusText) })
        }
      }

      if (sessions.length >= MAX_ACTIVE_ROOMS) {
        return json(429, { error: 'Max 2 active rooms allowed. End an existing room first.' })
      }

      const upstream = await fetch(API_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          tag,
          region,
          ublock,
          start_url: 'https://www.youtube.com',
          fps: 30,
          quality: { mode: 'smooth' },
          timeout: { offline: 120, inactive: 7200, absolute: 18000, warning: 120 },
        }),
      })
      const result = await readJson(upstream)
      if (!upstream.ok) return json(upstream.status, { error: upstreamError(result.data, result.text, upstream.statusText) })
      const response = sessionResponse(roomCode, result.data)
      if (!response) return json(502, { error: 'Hyperbeam returned an incomplete session.' })
      const sessionId = result.data.session_id || result.data.id
      await saveRoomSession(roomCode, sessionId, store)
      return response
    }

    const id = body.session_id
    if (!id) return json(400, { error: 'A session_id is required' })
    const upstream = await fetch(`${API_URL}/${encodeURIComponent(id)}`, { method, headers })
    const result = await readJson(upstream)
    if (!upstream.ok && upstream.status !== 404) return json(upstream.status, { error: upstreamError(result.data, result.text, upstream.statusText) })
    return json(200, { ended: true, session_id: id })
  } catch (error) {
    console.error('Hyperbeam request failed.', error)
    return json(502, { error: error instanceof Error ? error.message : 'Hyperbeam request failed' })
  }
}
