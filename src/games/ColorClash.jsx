import React, { useEffect, useState } from 'react'
import { ArrowRight, Check, CircleHelp, RotateCcw, Sparkles, X } from 'lucide-react'
import Dialog from '../components/Dialog.jsx'

const COLORS = ['red', 'blue', 'green', 'yellow']
const COLOR_LABEL = { red: 'Red', blue: 'Blue', green: 'Green', yellow: 'Yellow' }
const COLOR_HEX = { red: '#f26d7d', blue: '#4f9cf9', green: '#34d399', yellow: '#f5b942' }
const displayValue = (value) => ({ skip: '⊘', reverse: '↻', draw2: '+2', wild: '✦', wild4: '+4' }[value] || value)

export default function ColorClash({ gameState, clientId, onAction, busy }) {
  const [wildCard, setWildCard] = useState(null)
  const [showWin, setShowWin] = useState(false)
  const players = gameState?.players || []
  const localIndex = players.findIndex((player) => player.clientId === clientId)
  const spectator = localIndex < 0
  const local = players[localIndex]
  const current = players[gameState?.turnIndex]
  const hand = Array.isArray(gameState?.hands?.[clientId]) ? gameState.hands[clientId] : []
  const isMyTurn = localIndex >= 0 && current?.clientId === clientId && !gameState?.winner
  const top = gameState?.discardPile?.at(-1)
  const wildFourAllowed = (card) => !hand.some((candidate) => candidate.color === gameState.currentColor && candidate.id !== card.id)

  useEffect(() => {
    setShowWin(Boolean(gameState?.winner))
  }, [gameState?.winner])

  const play = (card) => {
    if (!isMyTurn || busy) return
    if (card.value === 'wild' || card.value === 'wild4') {
      setWildCard(card)
      return
    }
    void onAction({ type: 'play', cardId: card.id })
  }

  return (
    <section className="match-game color-match" aria-label="Color Clash match">
      <div className="match-head">
        <div>
          <span className="match-kicker">CASUAL CARD DUEL · {players.length} PLAYERS</span>
          <h1 className="game-page-title">Color Clash</h1>
        </div>
        <span className="uno-direction-pill">
          {gameState.direction === 1 ? '↻ Clockwise' : '↺ Counter-clockwise'}
        </span>
      </div>

      <div className="uno-players" aria-label="Opponents">
        {players
          .filter((player) => player.clientId !== clientId)
          .map((player) => {
            const cards = gameState.hands?.[player.clientId]
            const count = typeof cards === 'object' && !Array.isArray(cards) ? cards.count : gameState.handCounts?.[player.clientId] || 0
            return (
              <div className={`uno-opponent ${current?.clientId === player.clientId ? 'uno-active' : ''}`} key={player.clientId}>
                <div className="uno-opponent-avatar" style={{ '--player-color': player.color }}>
                  {player.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="uno-opponent-info">
                  <strong>{player.name}</strong>
                  <span className="uno-card-count">
                    <span className="uno-mini-stack" aria-hidden="true"><i /><i /><i /></span>
                    {count} {count === 1 ? 'card' : 'cards'}
                  </span>
                </div>
                {count === 1 && <span className="uno-callout">LAST</span>}
              </div>
            )
          })}
      </div>

      <div className="uno-table">
        <div className="uno-deck-wrap">
          <button
            type="button"
            className="uno-deck"
            onClick={() => isMyTurn && !busy && onAction({ type: 'draw' })}
            disabled={!isMyTurn || busy || Boolean(gameState.drawnCardId) || (!gameState.drawPile?.length && (gameState.discardPile?.length || 0) <= 1)}
            aria-label={`Draw a card, ${gameState.drawPile?.length || 0} cards left`}
          >
            <span className="uno-card-back">
              <i aria-hidden="true" />
              <b>CC</b>
            </span>
            <small>{gameState.drawPile?.length || 0} DRAW</small>
          </button>

          <span className="uno-table-arrow" aria-hidden="true">
            <ArrowRight size={14} />
          </span>

          <div className={`uno-card uno-discard card-${top?.color || 'wild'}`}>
            <small>{COLOR_LABEL[top?.color] || 'Wild'}</small>
            <strong>{displayValue(top?.value)}</strong>
            <i>{displayValue(top?.value)}</i>
          </div>
        </div>

        <div className="uno-table-meta">
          <div className="uno-current-color">
            <span>ACTIVE COLOR</span>
            <b style={{ '--uno-current': COLOR_HEX[gameState.currentColor] }}>
              <i aria-hidden="true" />
              {COLOR_LABEL[gameState.currentColor]}
            </b>
          </div>

          <div className={`uno-status ${isMyTurn ? 'is-your-turn' : ''}`} role="status">
            {gameState.winner
              ? `${players.find((player) => player.clientId === gameState.winner)?.name} wins the round!`
              : isMyTurn
                ? gameState.drawnCardId
                  ? 'Play the card you just drew.'
                  : 'Your turn — match color or symbol'
                : `Waiting for ${current?.name || 'player'}…`}
          </div>
        </div>
      </div>

      <div className={`uno-local-area ${isMyTurn ? 'uno-local-turn' : ''}`}>
        <div className="uno-local-heading">
          <span>
            <i style={{ '--player-color': local?.color || '#7d869c' }} aria-hidden="true" />
            {spectator ? 'Spectating this round' : `${local?.name || 'Your hand'} · ${hand.length} ${hand.length === 1 ? 'card' : 'cards'}`}
          </span>
          {!spectator && gameState.uno?.includes(clientId) && <strong className="uno-last-card">LAST CARD</strong>}
        </div>

        {spectator ? (
          <p className="uno-spectator-note">
            You joined after this round started. You can watch now and join when the next hand is dealt.
          </p>
        ) : (
          <>
            <div className="uno-hand" aria-label="Your hand">
              {hand.map((card) => {
                const legal =
                  isMyTurn &&
                  (!gameState.drawnCardId || gameState.drawnCardId === card.id) &&
                  (card.color === gameState.currentColor ||
                    card.value === top?.value ||
                    card.value === 'wild' ||
                    (card.value === 'wild4' && wildFourAllowed(card)))
                return (
                  <button
                    key={card.id}
                    type="button"
                    className={`uno-card uno-hand-card card-${card.color} ${legal ? 'uno-playable' : ''}`}
                    onClick={() => play(card)}
                    disabled={!isMyTurn || busy}
                    aria-label={`${COLOR_LABEL[card.color] || 'Wild'} ${card.value}`}
                  >
                    <small>{COLOR_LABEL[card.color] || 'Wild'}</small>
                    <strong>{displayValue(card.value)}</strong>
                    <i>{displayValue(card.value)}</i>
                  </button>
                )
              })}
            </div>

            <div className="match-bottomline">
              <span>{isMyTurn ? 'Play a highlighted card or draw from the deck.' : 'Opponents see only your card count.'}</span>
              <button
                type="button"
                className="quiet-game-button"
                onClick={() => onAction({ type: 'restart' })}
                disabled={busy}
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>Play Again</span>
              </button>
            </div>
          </>
        )}
      </div>

      <Dialog open={showWin && Boolean(gameState.winner)} onClose={() => setShowWin(false)} labelledBy="color-win-heading" className="game-win-dialog">
        <div className="game-win-card">
          <span className="win-spark"><Sparkles size={20} /></span>
          <span className="match-kicker">ROUND COMPLETE</span>
          <h3 id="color-win-heading">
            {gameState.winner === clientId
              ? 'You win!'
              : `${players.find((player) => player.clientId === gameState.winner)?.name} wins!`}
          </h3>
          <p>Deal another hand for the room?</p>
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

      <Dialog open={Boolean(wildCard)} onClose={() => setWildCard(null)} labelledBy="wild-heading" className="wild-dialog">
        <section className="wild-modal">
          <button type="button" className="wild-close" onClick={() => setWildCard(null)} aria-label="Cancel wild card">
            <X size={16} />
          </button>
          <span className="match-kicker">WILD CARD</span>
          <h3 id="wild-heading">Choose the next color</h3>
          <p>{wildCard?.value === 'wild4' ? 'Opponent draws 4 cards and loses their turn.' : 'Select the active color for the table.'}</p>
          <div className="wild-options">
            {COLORS.map((color) => (
              <button
                key={color}
                type="button"
                className={`wild-choice wild-${color}`}
                onClick={() => {
                  if (wildCard) void onAction({ type: 'play', cardId: wildCard.id, color })
                  setWildCard(null)
                }}
              >
                <span aria-hidden="true" />
                <strong>{COLOR_LABEL[color]}</strong>
                <Check size={14} aria-hidden="true" />
              </button>
            ))}
          </div>
          <div className="wild-note">
            <CircleHelp size={13} aria-hidden="true" />
            <span>
              {wildCard?.value === 'wild4'
                ? 'Wild +4 is legal only when you hold no card matching the current color.'
                : 'Everyone in the room will see the chosen color.'}
            </span>
          </div>
        </section>
      </Dialog>
    </section>
  )
}
