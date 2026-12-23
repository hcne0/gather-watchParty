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

  return <div className="match-game connect-match">
    <div className="match-topline"><span className="match-kicker">CLASSIC STRATEGY · 2 PLAYERS</span><div className="match-score"><span>{players[0]?.name || 'Player 1'} <b>{gameState?.scores?.[players[0]?.clientId] || 0}</b></span><i>—</i><span>{players[1]?.name || 'Player 2'} <b>{gameState?.scores?.[players[1]?.clientId] || 0}</b></span></div></div><h1 className="game-page-title">Connect Four</h1>
    <div className={`match-turn ${winner ? 'turn-finished' : ''}`} role="status">{winner === 'draw' ? 'A draw. Run it back?' : winner ? <><Trophy size={16}/>{players.find((player) => player.clientId === winner)?.name || 'Player'} takes the round</> : spectator ? 'Watching the match' : isMyTurn ? 'Your move — drop a disc' : `${current?.name || 'Opponent'} is thinking…`}</div>
    <div className="connect-four-board" onMouseLeave={() => setHoverColumn(-1)}>{Array.from({ length: 7 }, (_, column) => <button key={column} className={`c4-column ${hoverColumn === column && isMyTurn ? 'column-hover' : ''}`} onMouseEnter={() => setHoverColumn(column)} onFocus={() => setHoverColumn(column)} onBlur={() => setHoverColumn(-1)} onClick={() => { if (isMyTurn && !busy) onAction({ type: 'drop', column }) }} disabled={!isMyTurn || busy || Boolean(winner) || Boolean(gameState.board[column])} aria-label={`Drop disc in column ${column + 1}`}>
      {Array.from({ length: 6 }, (_, row) => {
        const index = row * 7 + column
        const owner = gameState.board[index]
        const ownerIndex = players.findIndex((player) => player.clientId === owner)
        return <span key={index} className={`c4-cell ${ownerIndex === 0 ? 'c4-coral' : ownerIndex === 1 ? 'c4-amber' : ''} ${winning.has(index) ? 'c4-winning' : ''} ${hoverColumn === column && isMyTurn && row === 0 && !owner ? 'c4-preview' : ''}`}/>
      })}
    </button>)}</div>
    <div className="match-bottomline"><span>{spectator ? `You're watching ${players.map((player) => player.name).join(' & ')}` : isMyTurn ? 'Choose any open column' : 'The board updates for both of you'}</span><button className="quiet-game-button" onClick={() => onAction({ type: 'restart' })} disabled={busy}><RotateCcw size={14}/>{winner ? 'Play Again' : 'Restart Match'}</button></div>
  </div>
}
