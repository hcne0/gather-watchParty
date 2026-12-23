import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { handler } from '../netlify/functions/room-state.js'

async function action(body) {
  const result = await handler({ httpMethod: 'POST', body: JSON.stringify(body) })
  return { status: result.statusCode, ...JSON.parse(result.body) }
}

test('room sync, app changes, authoritative games, private card hands, and leave', async () => {
  const roomCode = randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()
  const first = `first-${roomCode}`
  const second = `second-${roomCode}`

  let result = await action({ action: 'sync', roomCode, clientId: first, name: 'Alex' })
  assert.equal(result.status, 200)
  result = await action({ action: 'sync', roomCode, clientId: second, name: 'Sam' })
  assert.equal(result.room.participants.length, 2)

  result = await action({ action: 'setApp', roomCode, clientId: first, app: 'connect4' })
  assert.equal(result.room.activeApp, 'connect4')
  assert.equal(result.room.gameState.version, 1)
  for (const [clientId, column] of [[first, 0], [second, 6], [first, 1], [second, 6], [first, 2], [second, 5], [first, 3]]) {
    result = await action({ action: 'gameAction', roomCode, clientId, gameType: 'connect4', gameVersion: result.room.gameState.version, gameAction: { type: 'drop', column } })
    assert.equal(result.status, 200)
  }
  assert.equal(result.room.gameState.winner, first)
  assert.equal(result.room.gameState.winningCells.length, 4)
  assert.equal(result.room.gameState.scores[first], 1)
  assert.equal((await action({ action: 'gameAction', roomCode, clientId: second, gameType: 'connect4', gameVersion: result.room.gameState.version, gameAction: { type: 'drop', column: 2 } })).status, 409)

  result = await action({ action: 'setApp', roomCode, clientId: first, app: 'color-clash' })
  assert.equal(Array.isArray(result.room.gameState.hands[first]), true)
  assert.equal(result.room.gameState.hands[first].length, 7)
  assert.deepEqual(result.room.gameState.hands[second], { count: 7 })
  result = await action({ action: 'gameAction', roomCode, clientId: first, gameType: 'color-clash', gameVersion: result.room.gameState.version, gameAction: { type: 'draw' } })
  assert.equal(result.status, 200)
  assert.equal(result.room.gameState.hands[first].length, 8)
  const secondView = await action({ action: 'sync', roomCode, clientId: second, name: 'Sam' })
  assert.deepEqual(secondView.room.gameState.hands[first], { count: 8 })
  assert.equal(Array.isArray(secondView.room.gameState.hands[second]), true)

  result = await action({ action: 'setApp', roomCode, clientId: first, app: 'ludo' })
  assert.equal(result.room.gameState.tokens.length, 2)
  let movedFromYard = false
  for (let attempt = 0; attempt < 100 && !movedFromYard; attempt += 1) {
    const playerIndex = result.room.gameState.turnIndex
    const playerId = result.room.gameState.players[playerIndex].clientId
    result = await action({ action: 'gameAction', roomCode, clientId: playerId, gameType: 'ludo', gameVersion: result.room.gameState.version, gameAction: { type: 'roll' } })
    assert.equal(result.status, 200)
    if (result.room.gameState.dice === 6) {
      result = await action({ action: 'gameAction', roomCode, clientId: playerId, gameType: 'ludo', gameVersion: result.room.gameState.version, gameAction: { type: 'move', tokenIndex: 0 } })
      assert.equal(result.status, 200)
      assert.equal(result.room.gameState.tokens[playerIndex][0], 0)
      movedFromYard = true
    }
  }
  assert.equal(movedFromYard, true)
  result = await action({ action: 'gameAction', roomCode, clientId: second, gameType: 'ludo', gameVersion: result.room.gameState.version, gameAction: { type: 'restart' } })
  assert.equal(result.room.gameState.type, 'ludo')
  assert.deepEqual(result.room.gameState.tokens[0], [-1, -1, -1, -1])

  result = await action({ action: 'setApp', roomCode, clientId: first, app: 'browser', browserConfig: { region: 'EU', ublock: false, session_id: 'test-session' } })
  assert.equal(result.room.activeApp, 'browser')
  assert.deepEqual(result.room.browserConfig, { region: 'EU', ublock: false, session_id: 'test-session' })
  result = await action({ action: 'setApp', roomCode, clientId: first, app: 'hub' })
  assert.equal(result.room.activeApp, 'hub')
  assert.equal(result.room.browserConfig.session_id, null)

  result = await action({ action: 'leave', roomCode, clientId: second })
  assert.equal(result.status, 200)
  assert.equal(result.room.participants.length, 1)
})
