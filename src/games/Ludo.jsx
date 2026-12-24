import React, { useEffect, useState } from 'react'
import { Dices, RotateCcw, Trophy } from 'lucide-react'
import Dialog from '../components/Dialog.jsx'

const TRACK = [[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]]
const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47])
const COLORS = [
  { name: 'Coral', fill: '#f26d7d', dark: '#5e2330', lane: [[7,1],[7,2],[7,3],[7,4],[7,5]] },
  { name: 'Blue', fill: '#4f9cf9', dark: '#1e3a5f', lane: [[1,7],[2,7],[3,7],[4,7],[5,7]] },
  { name: 'Gold', fill: '#f5b942', dark: '#5a4313', lane: [[7,13],[7,12],[7,11],[7,10],[7,9]] },
  { name: 'Green', fill: '#34d399', dark: '#154d38', lane: [[13,7],[12,7],[11,7],[10,7],[9,7]] },
]
const YARDS = [[40,40],[400,40],[400,400],[40,400]]
const YARD_POINTS = [[82,82],[158,82],[82,158],[158,158]]
const cellCenter = ([row, col]) => [40 + col * 40 + 20, 40 + row * 40 + 20]

function starPath(cx, cy, outer = 8, inner = 3.5) {
  return Array.from({ length: 10 }, (_, index) => {
    const angle = -Math.PI / 2 + index * Math.PI / 5
    const radius = index % 2 ? inner : outer
    return `${index ? 'L' : 'M'}${cx + Math.cos(angle) * radius},${cy + Math.sin(angle) * radius}`
  }).join(' ') + 'Z'
}

function tokenCenter(playerIndex, progress, tokenIndex) {
  if (progress === -1) {
    const [yardX, yardY] = YARDS[playerIndex]
    const [dx, dy] = YARD_POINTS[tokenIndex]
    return [yardX + dx, yardY + dy]
  }
  if (progress === 57) return [340, 340]
  if (progress >= 52) return cellCenter(COLORS[playerIndex].lane[progress - 52])
  return cellCenter(TRACK[(playerIndex * 13 + progress) % 52])
}

export default function Ludo({ gameState, clientId, onAction, busy }) {
  const [showWin, setShowWin] = useState(false)
  const players = gameState?.players || []
  const playerIndex = players.findIndex((player) => player.clientId === clientId)
  const spectator = playerIndex < 0
  const current = players[gameState?.turnIndex]
  const isMyTurn = playerIndex >= 0 && current?.clientId === clientId && !gameState.winner
  const legal = new Set(isMyTurn ? gameState.legalTokens || [] : [])
  const winner = gameState.winner

  useEffect(() => {
    setShowWin(Boolean(winner))
  }, [winner])

  return (
    <section className="match-game ludo-match" aria-label="Ludo match">
      <div className="match-head">
        <div>
          <span className="match-kicker">CLASSIC TABLETOP · {players.length} PLAYERS</span>
          <h1 className="game-page-title">Ludo</h1>
        </div>
        <div className="ludo-players-inline">
          {players.map((player, index) => (
            <span
              key={player.clientId}
              className={index === gameState.turnIndex && !winner ? 'ludo-current-player' : ''}
            >
              <i style={{ '--ludo-color': COLORS[index].fill }} aria-hidden="true" />
              {player.name}
            </span>
          ))}
        </div>
      </div>

      <div className={`match-turn ${winner ? 'turn-finished' : isMyTurn ? 'turn-active' : ''}`} role="status">
        {winner ? (
          <>
            <Trophy size={15} aria-hidden="true" />
            <span>{players.find((player) => player.clientId === winner)?.name} brought all four tokens home!</span>
          </>
        ) : spectator ? (
          'Spectating this match — join in the next round.'
        ) : isMyTurn ? (
          gameState.dice === null
            ? 'Your turn — roll the dice'
            : `You rolled a ${gameState.dice} — select a highlighted token`
        ) : (
          `Waiting for ${current?.name || 'player'} to play…`
        )}
      </div>

      <div className="ludo-board-wrap">
        <svg
          className="ludo-svg-board"
          viewBox="0 0 680 680"
          role="group"
          aria-label="Ludo board with four colored home yards, safe star cells, and home lanes"
        >
          <rect x="12" y="12" width="656" height="656" rx="14" fill="#10131a" stroke="#2f3649" strokeWidth="3" />
          {YARDS.map(([x, y], index) => (
            <g key={`yard-${index}`}>
              <rect x={x} y={y} width="240" height="240" rx="10" fill={COLORS[index].dark} opacity=".48" stroke={COLORS[index].fill} strokeOpacity=".4" strokeWidth="2" />
              <rect x={x + 28} y={y + 28} width="184" height="184" rx="8" fill="#11141c" stroke={COLORS[index].fill} strokeOpacity=".3" strokeWidth="2" />
              {YARD_POINTS.map(([dx, dy], tokenIndex) => (
                <circle
                  key={tokenIndex}
                  cx={x + dx}
                  cy={y + dy}
                  r="17"
                  fill="#1a1f2c"
                  stroke={COLORS[index].fill}
                  strokeOpacity=".6"
                  strokeWidth="2"
                />
              ))}
            </g>
          ))}
          {TRACK.map(([row, col], index) => {
            const [cx, cy] = cellCenter([row, col])
            const safe = SAFE.has(index)
            return (
              <g key={`track-${index}`}>
                <rect
                  x={cx - 19}
                  y={cy - 19}
                  width="38"
                  height="38"
                  rx="4"
                  fill={safe ? '#242038' : '#181c26'}
                  stroke={safe ? '#8b7cf6' : '#2d3446'}
                  strokeWidth="1.4"
                />
                {safe && <path d={starPath(cx, cy, 10, 4)} fill="#c4b5fd" opacity=".9" />}
              </g>
            )
          })}
          {COLORS.map((color, index) =>
            color.lane.map(([row, col], step) => {
              const [cx, cy] = cellCenter([row, col])
              return (
                <rect
                  key={`lane-${index}-${step}`}
                  x={cx - 19}
                  y={cy - 19}
                  width="38"
                  height="38"
                  rx="4"
                  fill={color.fill}
                  fillOpacity=".75"
                  stroke="#10131a"
                  strokeWidth="1.5"
                />
              )
            }),
          )}
          <rect x="281" y="281" width="118" height="118" rx="4" fill="#12151e" stroke="#2f3649" strokeWidth="2" />
          <path d="M281 281 L340 340 L281 399 Z" fill={COLORS[0].fill} fillOpacity=".9" />
          <path d="M281 281 L399 281 L340 340 Z" fill={COLORS[1].fill} fillOpacity=".9" />
          <path d="M399 281 L399 399 L340 340 Z" fill={COLORS[2].fill} fillOpacity=".9" />
          <path d="M281 399 L399 399 L340 340 Z" fill={COLORS[3].fill} fillOpacity=".9" />
          <circle cx="340" cy="340" r="10" fill="#10131a" stroke="#f3f5fa" strokeOpacity=".35" strokeWidth="2" />

          {players.flatMap((player, ownerIndex) =>
            (gameState.tokens?.[ownerIndex] || []).map((progress, tokenIndex) => {
              const [cx, cy] = tokenCenter(ownerIndex, progress, tokenIndex)
              const movable = ownerIndex === playerIndex && legal.has(tokenIndex)
              const actionAllowed = movable && !busy && !winner
              return (
                <g
                  key={`${player.clientId}-${tokenIndex}`}
                  className={actionAllowed ? 'ludo-token-clickable' : ''}
                  role={actionAllowed ? 'button' : undefined}
                  tabIndex={actionAllowed ? 0 : undefined}
                  aria-label={`${player.name}, token ${tokenIndex + 1}${movable ? ', legal move' : ''}`}
                  onClick={() => {
                    if (actionAllowed) onAction({ type: 'move', tokenIndex })
                  }}
                  onKeyDown={(event) => {
                    if (actionAllowed && ['Enter', ' '].includes(event.key)) {
                      event.preventDefault()
                      onAction({ type: 'move', tokenIndex })
                    }
                  }}
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={movable ? 15 : 12}
                    fill={COLORS[ownerIndex].fill}
                    stroke={movable ? '#ffffff' : '#0e1118'}
                    strokeWidth={movable ? 4 : 2.2}
                  />
                  <circle cx={cx} cy={cy} r="4.5" fill="rgba(11,12,16,.52)" />
                </g>
              )
            }),
          )}
        </svg>
      </div>

      <div className="ludo-controls">
        <div
          className={`ludo-dice-face ${gameState.dice !== null ? 'dice-rolled' : ''} ${busy && gameState.dice === null ? 'dice-rolling' : ''}`}
          aria-live="polite"
        >
          {gameState.dice ?? <Dices size={22} />}
        </div>
        <span className="ludo-control-hint">
          {gameState.dice === null
            ? 'Roll a 6 to exit your home yard.'
            : 'Choose a highlighted token to move.'}
        </span>
        <button
          type="button"
          className="game-action-primary"
          onClick={() => onAction({ type: 'roll' })}
          disabled={!isMyTurn || busy || gameState.dice !== null}
        >
          <Dices size={15} aria-hidden="true" />
          <span>{gameState.dice === null ? 'Roll Dice' : 'Select Token'}</span>
        </button>
        <button
          type="button"
          className="quiet-game-button"
          onClick={() => onAction({ type: 'restart' })}
          disabled={busy}
        >
          <RotateCcw size={13} aria-hidden="true" />
          <span>Restart</span>
        </button>
      </div>

      <Dialog open={showWin && Boolean(winner)} onClose={() => setShowWin(false)} labelledBy="ludo-win-heading" className="game-win-dialog">
        <div className="game-win-card">
          <span className="win-spark"><Trophy size={20} /></span>
          <span className="match-kicker">MATCH COMPLETE</span>
          <h3 id="ludo-win-heading">
            {winner === clientId
              ? 'You brought them all home!'
              : `${players.find((player) => player.clientId === winner)?.name} wins!`}
          </h3>
          <p>Start another race with the room?</p>
          <button
            type="button"
            className="game-action-primary"
            onClick={() => {
              setShowWin(false)
              onAction({ type: 'restart' })
            }}
            disabled={busy}
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Play Again</span>
          </button>
        </div>
      </Dialog>
    </section>
  )
}
