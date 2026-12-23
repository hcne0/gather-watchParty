import { randomInt, randomUUID } from 'node:crypto'

const memory = new Map()
const locks = new Map()
const TTL = 45_000
const ROOM_CODE = /^[A-Z0-9]{6}$/
const APP_NAMES = new Set(['hub', 'browser', 'connect4', 'color-clash', 'ludo'])
const AVATAR_COLORS = ['#f27f77', '#77a9f7', '#e8b860', '#77c99a', '#bd8ef2', '#e78eb4']
const UNO_COLORS = ['red', 'blue', 'green', 'yellow']
const SAFE_STEPS = new Set([0, 8, 13, 21, 26, 34, 39, 47])
const LUDO_STARTS = [0, 13, 26, 39]
const LUDO_COLORS = ['coral', 'blue', 'gold', 'green']
const TRACK = [
  [6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],
  [1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],
  [8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],
  [13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0],
]

const json = (statusCode, body) => ({ statusCode, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, body: JSON.stringify(body) })
const bodyOf = (event) => { try { return JSON.parse(event.body || '{}') } catch { return null } }
const codeOf = (value) => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '')

async function getStore() {
  try {
    const { getStore: getNetlifyStore } = await import('@netlify/blobs')
    return getNetlifyStore('gather-room-state')
  } catch (error) {
    if (error?.name !== 'MissingBlobsEnvironmentError') console.error('Room state Blob store is unavailable; using process memory.', error)
    return null
  }
}

async function readRoom(roomCode, store) {
  if (store) {
    try {
      const value = await store.get(roomCode, { type: 'json' })
      if (value && typeof value === 'object') {
        memory.set(roomCode, value)
        return value
      }
    } catch (error) {
      console.error('Could not read room state.', error)
      throw error
    }
  }
  return memory.get(roomCode) || null
}

async function saveRoom(roomCode, room, store) {
  memory.set(roomCode, room)
  if (!store) return
  try { await store.setJSON(roomCode, room) }
  catch (error) { console.error('Could not persist room state.', error); throw error }
}

async function locked(roomCode, task) {
  const previous = locks.get(roomCode) || Promise.resolve()
  let release
  const current = new Promise((resolve) => { release = resolve })
  locks.set(roomCode, current)
  await previous
  try { return await task() }
  finally {
    release()
    if (locks.get(roomCode) === current) locks.delete(roomCode)
  }
}

function newRoom(roomCode) {
  return { roomCode, participants: [], activeApp: 'hub', browserConfig: { region: 'AS', ublock: true, session_id: null }, gameState: null, updatedAt: Date.now() }
}

function freshUnoDeck() {
  const deck = []
  for (const color of UNO_COLORS) {
    deck.push({ id: randomUUID(), color, value: '0' })
    for (let value = 1; value <= 9; value += 1) for (let copy = 0; copy < 2; copy += 1) deck.push({ id: randomUUID(), color, value: String(value) })
    for (const value of ['skip', 'reverse', 'draw2']) for (let copy = 0; copy < 2; copy += 1) deck.push({ id: randomUUID(), color, value })
  }
  for (let copy = 0; copy < 4; copy += 1) {
    deck.push({ id: randomUUID(), color: 'wild', value: 'wild' })
    deck.push({ id: randomUUID(), color: 'wild', value: 'wild4' })
  }
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const swap = randomInt(index + 1)
    ;[deck[index], deck[swap]] = [deck[swap], deck[index]]
  }
  return deck
}

function dealUno(players) {
  const deck = freshUnoDeck()
  const hands = Object.fromEntries(players.map((player) => [player.clientId, deck.splice(0, 7)]))
  const firstNumber = deck.findIndex((card) => card.color !== 'wild' && /^\d$/.test(card.value))
  const [top] = deck.splice(firstNumber, 1)
  return { type: 'color-clash', players, hands, drawPile: deck, discardPile: [top], currentColor: top.color, direction: 1, turnIndex: 0, drawnCardId: null, winner: null, uno: [] }
}

function newGame(app, participants, previous) {
  const eligible = participants.slice(0, app === 'ludo' ? 4 : app === 'color-clash' ? 8 : 2).map((person, index) => ({
    clientId: person.clientId,
    name: person.name,
    color: LUDO_COLORS[index % LUDO_COLORS.length],
    start: LUDO_STARTS[index % LUDO_STARTS.length],
  }))
  let game
  if (app === 'connect4') game = { type: app, players: eligible.slice(0, 2), board: Array(42).fill(null), turnIndex: 0, winner: null, winningCells: [], scores: previous?.scores || {} }
  else if (app === 'color-clash') game = dealUno(eligible)
  else if (app === 'ludo') game = { type: app, players: eligible, tokens: eligible.map(() => [-1, -1, -1, -1]), turnIndex: 0, dice: null, legalTokens: [], winner: null }
  if (game) { game.version = (previous?.version || 0) + 1; game.updatedAt = Date.now() }
  return game || null
}

function findConnectFour(board, playerId) {
  const cells = (row, column) => row < 0 || row > 5 || column < 0 || column > 6 ? null : board[row * 7 + column]
  for (let row = 0; row < 6; row += 1) for (let column = 0; column < 7; column += 1) {
    if (cells(row, column) !== playerId) continue
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const line = Array.from({ length: 4 }, (_, step) => [row + dr * step, column + dc * step])
      if (line.every(([r, c]) => cells(r, c) === playerId)) return line.map(([r, c]) => r * 7 + c)
    }
  }
  return []
}

function nextIndex(index, direction, count, steps = 1) { return (index + direction * steps + count * steps) % count }
function takeCards(game, count) {
  const cards = []
  while (cards.length < count) {
    if (!game.drawPile.length) {
      if (game.discardPile.length <= 1) break
      const top = game.discardPile.at(-1)
      game.drawPile = game.discardPile.slice(0, -1)
      game.discardPile = [top]
      for (let index = game.drawPile.length - 1; index > 0; index -= 1) {
        const swap = randomInt(index + 1)
        ;[game.drawPile[index], game.drawPile[swap]] = [game.drawPile[swap], game.drawPile[index]]
      }
    }
    cards.push(game.drawPile.pop())
  }
  return cards
}

function isUnoCardPlayable(card, game, hand) {
  const top = game.discardPile.at(-1)
  if (card.value === 'wild') return true
  if (card.value === 'wild4') return !hand.some((candidate) => candidate.color === game.currentColor && candidate.id !== card.id)
  return card.color === game.currentColor || card.value === top.value
}

function applyColorClash(game, clientId, action) {
  const players = game.players
  const playerIndex = players.findIndex((player) => player.clientId === clientId)
  if (playerIndex < 0 || playerIndex !== game.turnIndex) throw new Error('It is not your turn.')
  const hand = game.hands[clientId]
  if (action.type === 'draw') {
    if (game.drawnCardId) throw new Error('Play the card you just drew or wait for the next turn.')
    hand.push(...takeCards(game, 1))
    const drawn = hand.at(-1)
    if (drawn && isUnoCardPlayable(drawn, game, hand)) game.drawnCardId = drawn.id
    else game.turnIndex = nextIndex(playerIndex, game.direction, players.length)
    game.uno = players.filter((player) => game.hands[player.clientId].length === 1).map((player) => player.clientId)
    return
  }
  if (action.type !== 'play') throw new Error('Unknown Color Clash move.')
  if (game.drawnCardId && game.drawnCardId !== action.cardId) throw new Error('After drawing, you can only play the card you drew.')
  const cardIndex = hand.findIndex((card) => card.id === action.cardId)
  if (cardIndex < 0) throw new Error('That card is not in your hand.')
  const card = hand[cardIndex]
  const isWild = card.value === 'wild' || card.value === 'wild4'
  if (!isUnoCardPlayable(card, game, hand)) throw new Error(card.value === 'wild4' ? 'Wild +4 is only legal when you have no card in the current color.' : 'Play a matching color or card.')
  if (isWild && !UNO_COLORS.includes(action.color)) throw new Error('Choose a color for your Wild card.')
  hand.splice(cardIndex, 1)
  game.drawnCardId = null
  game.discardPile.push(card)
  game.currentColor = isWild ? action.color : card.color
  if (!hand.length) {
    game.winner = clientId
    game.uno = []
    return
  }
  let steps = 1
  if (card.value === 'skip') steps = 2
  if (card.value === 'reverse') {
    game.direction *= -1
    steps = players.length === 2 ? 2 : 1
  }
  if (card.value === 'draw2' || card.value === 'wild4') {
    const target = nextIndex(playerIndex, game.direction, players.length)
    const victim = players[target]
    game.hands[victim.clientId].push(...takeCards(game, card.value === 'draw2' ? 2 : 4))
    steps = 2
  }
  game.turnIndex = nextIndex(playerIndex, game.direction, players.length, steps)
  game.uno = players.filter((player) => game.hands[player.clientId].length === 1).map((player) => player.clientId)
}

function ludoLegalTokens(game, playerIndex, roll) {
  return game.tokens[playerIndex].flatMap((position, tokenIndex) => {
    if (position === -1 && roll === 6) return [tokenIndex]
    if (position >= 0 && position < 57 && position + roll <= 57) return [tokenIndex]
    return []
  })
}

function applyLudo(game, clientId, action) {
  const index = game.players.findIndex((player) => player.clientId === clientId)
  if (index < 0 || index !== game.turnIndex) throw new Error('It is not your turn.')
  const player = game.players[index]
  if (action.type === 'roll') {
    if (game.dice !== null) throw new Error('Move one of your highlighted tokens first.')
    const dice = randomInt(1, 7)
    const legalTokens = ludoLegalTokens(game, index, dice)
    if (!legalTokens.length) {
      game.dice = null
      game.legalTokens = []
      if (dice !== 6) game.turnIndex = (index + 1) % game.players.length
      return
    }
    game.dice = dice
    game.legalTokens = legalTokens
    return
  }
  if (action.type !== 'move' || game.dice === null) throw new Error('Roll the dice before moving.')
  const tokenIndex = Number(action.tokenIndex)
  if (!game.legalTokens.includes(tokenIndex)) throw new Error('That token cannot move with this roll.')
  const oldPosition = game.tokens[index][tokenIndex]
  const newPosition = oldPosition === -1 ? 0 : oldPosition + game.dice
  game.tokens[index][tokenIndex] = newPosition
  let captured = false
  if (newPosition <= 51) {
    const globalStep = (player.start + newPosition) % 52
    if (!SAFE_STEPS.has(globalStep)) for (let opponentIndex = 0; opponentIndex < game.players.length && !captured; opponentIndex += 1) {
      if (opponentIndex === index) continue
      const opponent = game.players[opponentIndex]
      const capturedToken = game.tokens[opponentIndex].findIndex((position) => position >= 0 && position <= 51 && (opponent.start + position) % 52 === globalStep)
      if (capturedToken >= 0) { game.tokens[opponentIndex][capturedToken] = -1; captured = true }
    }
  }
  const rolledSix = game.dice === 6
  const won = game.tokens[index].every((position) => position === 57)
  game.dice = null
  game.legalTokens = []
  if (won) game.winner = clientId
  else if (!rolledSix && !captured) game.turnIndex = (index + 1) % game.players.length
}

function sanitized(room, clientId) {
  const output = structuredClone(room)
  if (output.gameState?.type === 'color-clash') {
    const hands = output.gameState.hands || {}
    output.gameState.hands = Object.fromEntries(Object.entries(hands).map(([owner, cards]) => [owner, owner === clientId && Array.isArray(cards) ? cards : { count: Array.isArray(cards) ? cards.length : cards?.count || 0 }]))
    output.gameState.handCounts = Object.fromEntries(Object.entries(hands).map(([owner, cards]) => [owner, Array.isArray(cards) ? cards.length : cards?.count || 0]))
  }
  return output
}

async function handleAction(body) {
  const roomCode = codeOf(body.roomCode)
  const clientId = String(body.clientId || '')
  if (!ROOM_CODE.test(roomCode) || !clientId || clientId.length > 100) return json(400, { error: 'A valid 6-character roomCode and clientId are required.' })
  if (!['sync', 'setApp', 'gameAction', 'leave'].includes(body.action)) return json(400, { error: 'Unknown room action.' })

  return locked(roomCode, async () => {
    const store = await getStore()
    let room = await readRoom(roomCode, store) || newRoom(roomCode)
    const now = Date.now()
    room.participants = room.participants.filter((person) => now - person.lastSeen <= TTL)

    if (body.action === 'leave') {
      room.participants = room.participants.filter((person) => person.clientId !== clientId)
      room.updatedAt = now
      await saveRoom(roomCode, room, store)
      return json(200, { room: sanitized(room, clientId) })
    }

    if (body.action === 'sync') {
      const name = String(body.name || '').trim().slice(0, 40)
      if (!name) return json(400, { error: 'A name is required.' })
      const existing = room.participants.find((person) => person.clientId === clientId)
      const requestedColor = /^#[0-9a-f]{6}$/i.test(body.color) ? body.color : AVATAR_COLORS[0]
      const used = new Set(room.participants.filter((person) => person.clientId !== clientId).map((person) => person.color))
      const color = existing?.color && !used.has(existing.color) ? existing.color : !used.has(requestedColor) ? requestedColor : AVATAR_COLORS.find((candidate) => !used.has(candidate)) || requestedColor
      const participant = { clientId, name, color, lastSeen: now }
      const at = room.participants.findIndex((person) => person.clientId === clientId)
      if (at < 0) room.participants.push(participant)
      else room.participants[at] = participant
      if (room.gameState?.players) room.gameState.players = room.gameState.players.map((player) => {
        const active = room.participants.find((person) => person.clientId === player.clientId)
        return active ? { ...player, name: active.name } : player
      })
      room.updatedAt = now
    }

    if (body.action === 'setApp') {
      if (!room.participants.some((person) => person.clientId === clientId)) return json(403, { error: 'Join the room before choosing an activity.' })
      const app = String(body.app || '')
      if (!APP_NAMES.has(app)) return json(400, { error: 'That activity is not available.' })
      if (app === 'browser') {
        const region = body.browserConfig?.region || room.browserConfig?.region || 'AS'
        const ublock = body.browserConfig?.ublock ?? room.browserConfig?.ublock ?? true
        if (!['AS', 'EU', 'NA'].includes(region) || typeof ublock !== 'boolean') return json(400, { error: 'Browser settings are invalid.' })
        room.browserConfig = { region, ublock, session_id: body.browserConfig?.session_id || room.browserConfig?.session_id || null }
        room.gameState = null
      } else if (app === 'hub') {
        room.browserConfig = { region: room.browserConfig?.region || 'AS', ublock: room.browserConfig?.ublock ?? true, session_id: null }
        room.gameState = null
      } else {
        const needed = app === 'ludo' ? 2 : 2
        if (room.participants.length < needed) return json(409, { error: 'At least two players must be in the room to start a game.' })
        if (app === 'ludo' && room.participants.length > 4) return json(409, { error: 'Ludo supports up to four players.' })
        room.gameState = newGame(app, room.participants, room.gameState)
        room.browserConfig = { region: room.browserConfig?.region || 'AS', ublock: room.browserConfig?.ublock ?? true, session_id: null }
      }
      room.activeApp = app
      room.updatedAt = now
    }

    if (body.action === 'gameAction') {
      if (!room.participants.some((person) => person.clientId === clientId)) return json(403, { error: 'Join the room before playing.' })
      if (!room.gameState || !['connect4', 'color-clash', 'ludo'].includes(room.activeApp)) return json(409, { error: 'There is no active game in this room.' })
      const game = room.gameState
      const action = body.gameAction || {}
      if (body.gameType !== room.activeApp) return json(409, { error: 'The room switched games. Syncing the current match.' })
      if (Number(body.gameVersion) !== Number(game.version)) return json(409, { error: 'The match changed. Syncing the latest state.' })
      if (action.type === 'restart') {
        const scores = game.scores || {}
        room.gameState = newGame(room.activeApp, room.participants, { scores })
        room.gameState.version = (game.version || 0) + 1
        room.gameState.updatedAt = now
      } else if (game.type === 'connect4') {
        const player = game.players[game.turnIndex]
        if (player?.clientId !== clientId || game.winner) return json(409, { error: 'It is not your turn.' })
        const column = Number(action.column)
        if (!Number.isInteger(column) || column < 0 || column > 6) return json(400, { error: 'Choose a valid column.' })
        let target = -1
        for (let row = 5; row >= 0; row -= 1) if (!game.board[row * 7 + column]) { target = row * 7 + column; break }
        if (target < 0) return json(409, { error: 'That column is full.' })
        game.board[target] = clientId
        const winningCells = findConnectFour(game.board, clientId)
        if (winningCells.length) {
          game.winner = clientId
          game.winningCells = winningCells
          game.scores[clientId] = (game.scores[clientId] || 0) + 1
        } else if (game.board.every(Boolean)) game.winner = 'draw'
        else game.turnIndex = 1 - game.turnIndex
      } else if (game.type === 'color-clash') {
        if (game.winner) return json(409, { error: 'This round is over. Restart to play again.' })
        try { applyColorClash(game, clientId, action) } catch (error) { return json(409, { error: error.message }) }
      } else if (game.type === 'ludo') {
        if (game.winner) return json(409, { error: 'This match is over. Restart to play again.' })
        try { applyLudo(game, clientId, action) } catch (error) { return json(409, { error: error.message }) }
      }
      if (action.type !== 'restart') {
        game.version = (game.version || 0) + 1
        game.updatedAt = now
      }
      room.updatedAt = now
    }

    try { await saveRoom(roomCode, room, store) }
    catch { return json(503, { error: 'Room state could not be saved. Please retry.' }) }
    return json(200, { room: sanitized(room, clientId) })
  })
}

export const handler = async (event) => {
  if (String(event.httpMethod || '').toUpperCase() !== 'POST') return json(405, { error: 'Method not allowed.' })
  const body = bodyOf(event)
  if (!body) return json(400, { error: 'Request body must be valid JSON.' })
  try { return await handleAction(body) }
  catch (error) {
    console.error('Room-state action failed.', error)
    return json(500, { error: error instanceof Error ? error.message : 'Room state is temporarily unavailable.' })
  }
}
