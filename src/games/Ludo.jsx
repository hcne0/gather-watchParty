import React, { useEffect, useState } from 'react'
import { Dices, RotateCcw, Trophy } from 'lucide-react'
import Dialog from '../components/Dialog.jsx'

const TRACK = [[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]]
const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47])
const COLORS = [{ name: 'Coral', fill: '#fb7185', dark: '#7f263d', lane: [[7,1],[7,2],[7,3],[7,4],[7,5]] }, { name: 'Blue', fill: '#60a5fa', dark: '#254a78', lane: [[1,7],[2,7],[3,7],[4,7],[5,7]] }, { name: 'Gold', fill: '#facc15', dark: '#715315', lane: [[7,13],[7,12],[7,11],[7,10],[7,9]] }, { name: 'Green', fill: '#4ade80', dark: '#236143', lane: [[13,7],[12,7],[11,7],[10,7],[9,7]] }]
const YARDS = [[40,40],[360,40],[360,360],[40,360]]
const YARD_POINTS = [[2,2],[3,2],[2,3],[3,3]]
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
    const [col, row] = YARD_POINTS[tokenIndex]
    return [yardX + 40 + col * 40, yardY + 40 + row * 40]
  }
  if (progress === 57) return [340, 340]
  if (progress >= 52) return cellCenter(COLORS[playerIndex].lane[progress - 52])
  return cellCenter(TRACK[(playerIndex * 13 + progress) % 52])
}

export default function Ludo({ gameState, clientId, onAction, busy }) {
  const [showWin, setShowWin] = useState(false)
  const players = gameState?.players || []
  const playerIndex = players.findIndex((player) => player.clientId === clientId)
  const current = players[gameState?.turnIndex]
  const isMyTurn = playerIndex >= 0 && current?.clientId === clientId && !gameState.winner
  const legal = new Set(isMyTurn ? gameState.legalTokens || [] : [])
  const winner = gameState.winner
  useEffect(() => { setShowWin(Boolean(winner)) }, [winner])

  return <div className="match-game ludo-match">
    <div className="match-topline"><span className="match-kicker">LUDO · {players.length} PLAYERS</span><div className="ludo-players-inline">{players.map((player, index) => <span key={player.clientId} className={index === gameState.turnIndex ? 'ludo-current-player' : ''}><i style={{ '--ludo-color': COLORS[index].fill }}/>{player.name}</span>)}</div></div><h1 className="game-page-title">Ludo</h1>
    <div className={`ludo-turn-banner ${isMyTurn ? 'is-your-turn' : ''}`} role="status">{winner ? <><Trophy size={16}/>{players.find((player) => player.clientId === winner)?.name} got all four home!</> : isMyTurn ? gameState.dice === null ? 'Your turn — roll the dice' : `You rolled a ${gameState.dice} — move a glowing token` : `${current?.name || 'Player'} is taking a turn`}</div>
    <div className="ludo-board-wrap"><svg className="ludo-svg-board" viewBox="0 0 680 680" role="group" aria-label="Ludo board with four colored home areas, safe stars, and the home lanes">
      <rect x="9" y="9" width="662" height="662" rx="25" fill="#14151b" stroke="#363640" strokeWidth="2"/>
      {YARDS.map(([x, y], index) => <g key={`yard-${index}`}><rect x={x} y={y} width="200" height="200" rx="18" fill={COLORS[index].dark} opacity=".42"/><rect x={x + 27} y={y + 27} width="146" height="146" rx="16" fill="#13141a" stroke={COLORS[index].fill} strokeOpacity=".28" strokeWidth="2"/>{YARD_POINTS.map(([col, row], tokenIndex) => <circle key={tokenIndex} cx={x + 40 + col * 40} cy={y + 40 + row * 40} r="15" fill="#20212a" stroke={COLORS[index].fill} strokeOpacity=".56" strokeWidth="2"/>)}</g>)}
      {TRACK.map(([row, col], index) => { const [cx, cy] = cellCenter([row, col]); const safe = SAFE.has(index); return <g key={`track-${index}`}><rect x={cx - 19} y={cy - 19} width="38" height="38" rx="7" fill={safe ? '#292533' : '#1e2028'} stroke={safe ? '#78699f' : '#343640'} strokeWidth="1.3"/>{safe && <path d={starPath(cx, cy, 10, 4)} fill="#d4b7ff" opacity=".88"/>}</g> })}
      {COLORS.map((color, index) => color.lane.map(([row, col], step) => { const [cx, cy] = cellCenter([row, col]); return <rect key={`lane-${index}-${step}`} x={cx - 19} y={cy - 19} width="38" height="38" rx="7" fill={color.fill} fillOpacity=".72" stroke="#13141a" strokeWidth="1.3"/> }))}
      <path d="M320 320 L340 340 L320 360 Z" fill={COLORS[0].fill}/><path d="M320 320 L360 320 L340 340 Z" fill={COLORS[1].fill}/><path d="M360 320 L360 360 L340 340 Z" fill={COLORS[2].fill}/><path d="M320 360 L360 360 L340 340 Z" fill={COLORS[3].fill}/>
      {players.flatMap((player, ownerIndex) => (gameState.tokens?.[ownerIndex] || []).map((progress, tokenIndex) => {
        const [cx, cy] = tokenCenter(ownerIndex, progress, tokenIndex)
        const movable = ownerIndex === playerIndex && legal.has(tokenIndex)
        const actionAllowed = movable && !busy && !winner
        return <g key={`${player.clientId}-${tokenIndex}`} className={actionAllowed ? 'ludo-token-clickable' : ''} role={actionAllowed ? 'button' : undefined} tabIndex={actionAllowed ? 0 : undefined} aria-label={`${player.name}, token ${tokenIndex + 1}${movable ? ', legal move' : ''}`} onClick={() => { if (actionAllowed) onAction({ type: 'move', tokenIndex }) }} onKeyDown={(event) => { if (actionAllowed && ['Enter', ' '].includes(event.key)) { event.preventDefault(); onAction({ type: 'move', tokenIndex }) } }}><circle cx={cx} cy={cy} r={movable ? 15 : 12} fill={COLORS[ownerIndex].fill} stroke={movable ? '#fff' : '#171820'} strokeWidth={movable ? 4 : 2}/><circle cx={cx} cy={cy} r="4" fill="rgba(18,18,25,.55)"/></g>
      }))}
    </svg></div>
    <div className="ludo-controls"><div className={`ludo-dice-face ${gameState.dice !== null ? 'dice-rolled' : ''} ${busy && gameState.dice === null ? 'dice-rolling' : ''}`} aria-live="polite">{gameState.dice ?? <Dices size={23}/>}</div><span>{gameState.dice === null ? 'Need a six to leave home.' : 'Choose one of your glowing tokens.'}</span><button className="game-action-primary" onClick={() => onAction({ type: 'roll' })} disabled={!isMyTurn || busy || gameState.dice !== null}><Dices size={16}/>{gameState.dice === null ? 'Roll dice' : 'Choose a token'}</button><button className="quiet-game-button" onClick={() => onAction({ type: 'restart' })} disabled={busy}><RotateCcw size={14}/>Restart Match</button></div>
    <Dialog open={showWin && Boolean(winner)} onClose={() => setShowWin(false)} labelledBy="ludo-win-heading" className="game-win-dialog"><div className="game-win-card"><span className="win-spark"><Trophy size={20}/></span><span className="match-kicker">MATCH COMPLETE</span><h3 id="ludo-win-heading">{winner === clientId ? 'You brought them all home!' : `${players.find((player) => player.clientId === winner)?.name} wins!`}</h3><p>Another race?</p><button className="game-action-primary" onClick={() => { setShowWin(false); onAction({ type: 'restart' }) }} disabled={busy}><RotateCcw size={15}/>Play Again</button></div></Dialog>
  </div>
}
