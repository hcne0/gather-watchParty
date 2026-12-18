const memory = new Map()
const TTL = 45_000
const COLORS = ['#6366f1', '#a855f7', '#ec4899', '#f97316', '#14b8a6', '#3b82f6', '#84cc16', '#eab308']

function response(statusCode, body) {
  return { statusCode, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, body: JSON.stringify(body) }
}

function bodyOf(event) {
  try { return JSON.parse(event.body || '{}') } catch { return null }
}

async function readRoom(roomCode) {
  try {
    const { getStore } = await import('@netlify/blobs')
    const store = getStore('watch-party-presence')
    const users = await store.get(roomCode, { type: 'json' })
    const merged = new Map((Array.isArray(users) ? users : []).map((user) => [user.clientId, user]))
    for (const user of memory.get(roomCode) || []) {
      const current = merged.get(user.clientId)
      if (!current || user.lastSeen > current.lastSeen) merged.set(user.clientId, user)
    }
    return { users: [...merged.values()], store }
  } catch {
    return { users: memory.get(roomCode) || [], store: null }
  }
}

async function saveRoom(roomCode, users, store) {
  memory.set(roomCode, users)
  if (store) {
    try { await store.setJSON(roomCode, users) } catch { /* local development fallback */ }
  }
}

export const handler = async (event) => {
  const method = String(event.httpMethod || '').toUpperCase()
  if (!['POST', 'DELETE'].includes(method)) return response(405, { error: 'Method not allowed' })
  const body = bodyOf(event)
  if (!body) return response(400, { error: 'Request body must be valid JSON' })
  const roomCode = String(body.roomCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  const clientId = String(body.clientId || '')
  if (roomCode.length < 4 || roomCode.length > 12 || !clientId || clientId.length > 100) return response(400, { error: 'A valid roomCode and clientId are required' })

  const { users: existing, store } = await readRoom(roomCode)
  const active = existing.filter((user) => Date.now() - user.lastSeen <= TTL)
  if ((method === 'POST' && body.action === 'leave') || method === 'DELETE') {
    const users = active.filter((user) => user.clientId !== clientId)
    await saveRoom(roomCode, users, store)
    return response(200, { users })
  }

  if (method === 'POST') {
    const name = String(body.name || '').trim().slice(0, 40)
    if (!name) return response(400, { error: 'A name is required' })
    const index = active.findIndex((entry) => entry.clientId === clientId)
    const usedColors = new Set(active.filter((entry) => entry.clientId !== clientId).map((entry) => entry.color))
    const requestedColor = /^#[0-9a-f]{6}$/i.test(body.color) ? body.color : '#6366f1'
    const previousColor = index >= 0 ? active[index].color : null
    const color = previousColor && !usedColors.has(previousColor)
      ? previousColor
      : !usedColors.has(requestedColor) ? requestedColor : COLORS.find((candidate) => !usedColors.has(candidate)) || requestedColor
    const user = { clientId, name, color, lastSeen: Date.now() }
    if (index >= 0) active[index] = user
    else active.push(user)
    await saveRoom(roomCode, active, store)
    return response(200, { users: active })
  }

  const users = active.filter((user) => user.clientId !== clientId)
  await saveRoom(roomCode, users, store)
  return response(200, { users })
}
