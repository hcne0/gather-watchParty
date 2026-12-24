import React, { useState } from 'react'
import { RotateCcw, Trophy } from 'lucide-react'

export default function ConnectFour({ gameState, clientId, onAction, busy }) {
  const [hoverColumn, setHoverColumn] = useState(-1)
  const players = gameState?.players || []
  const current = players[gameState?.turnIndex]
  const ownIndex = players.findIndex((player) => player.clientId === clientId)
  const spectator = ownIndex < 0
  const winner = gameState?.winner
  const isMyTurn = !spectator && !winner && current?.clientId === clientId
  const winning = new Set(gameState?.winningCells || [])

  return (
    <section className="match-game connect-match" aria-label="Connect Four match">
      <div className="match-head">
        <div>
          <span className="match-kicker">STRATEGY · 2 PLAYERS</span>
          <h1 className="game-page-title">Connect Four</h1>
        </div>

        <div className="match-score" aria-label="Match score">
          <span className={`score-player ${gameState?.turnIndex === 0 && !winner ? 'is-turn' : ''}`}>
            <i className="disc-dot is-coral" aria-hidden="true" />
            <span className="score-name">{players[0]?.name || 'Player 1'}</span>
            <b>{gameState?.scores?.[players[0]?.clientId] || 0}</b>
          </span>
          <span className="score-sep" aria-hidden="true">:</span>
          <span className={`score-player ${gameState?.turnIndex === 1 && !winner ? 'is-turn' : ''}`}>
            <b>{gameState?.scores?.[players[1]?.clientId] || 0}</b>
            <span className="score-name">{players[1]?.name || 'Player 2'}</span>
            <i className="disc-dot is-amber" aria-hidden="true" />
          </span>
        </div>
      </div>

      <div className={`match-turn ${winner ? 'turn-finished' : isMyTurn ? 'turn-active' : ''}`} role="status">
        {winner === 'draw' ? (
          'Draw game. Run it back?'
        ) : winner ? (
          <>
            <Trophy size={15} aria-hidden="true" />
            <span>{players.find((player) => player.clientId === winner)?.name || 'Player'} takes the round!</span>
          </>
        ) : spectator ? (
          `Spectating ${players.map((player) => player.name).join(' vs ')}`
        ) : isMyTurn ? (
          'Your turn — choose a column to drop a disc'
        ) : (
          `Waiting for ${current?.name || 'opponent'} to move…`
        )}
      </div>

      <div className="connect-four-wrap">
        <div className="connect-four-board" onMouseLeave={() => setHoverColumn(-1)}>
          {Array.from({ length: 7 }, (_, column) => (
            <button
              key={column}
              type="button"
              className={`c4-column ${hoverColumn === column && isMyTurn ? 'column-hover' : ''}`}
              onMouseEnter={() => setHoverColumn(column)}
              onFocus={() => setHoverColumn(column)}
              onBlur={() => setHoverColumn(-1)}
              onClick={() => {
                if (isMyTurn && !busy) onAction({ type: 'drop', column })
              }}
              disabled={!isMyTurn || busy || Boolean(winner) || Boolean(gameState.board[column])}
              aria-label={`Drop disc in column ${column + 1}`}
            >
              {Array.from({ length: 6 }, (_, row) => {
                const index = row * 7 + column
                const owner = gameState.board[index]
                const ownerIndex = players.findIndex((player) => player.clientId === owner)
                return (
                  <span
                    key={index}
                    className={`c4-cell ${ownerIndex === 0 ? 'c4-coral' : ownerIndex === 1 ? 'c4-amber' : ''} ${winning.has(index) ? 'c4-winning' : ''} ${hoverColumn === column && isMyTurn && row === 0 && !owner ? 'c4-preview' : ''}`}
                  />
                )
              })}
            </button>
          ))}
        </div>
      </div>

      <div className="match-bottomline">
        <span>
          {spectator
            ? `Watching ${players.map((player) => player.name).join(' & ')}`
            : isMyTurn
              ? 'Click any open column to drop your disc'
              : 'Synced live for both players'}
        </span>
        <button
          type="button"
          className="quiet-game-button"
          onClick={() => onAction({ type: 'restart' })}
          disabled={busy}
        >
          <RotateCcw size={13} aria-hidden="true" />
          <span>{winner ? 'Play Again' : 'Restart Match'}</span>
        </button>
      </div>
    </section>
  )
}
