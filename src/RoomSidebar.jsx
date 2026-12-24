import React, { useState } from 'react'
import { ArrowLeft, Check, Pencil, RotateCcw, X } from 'lucide-react'

const APP_LABEL = {
  hub: 'Activity Hub',
  browser: 'Shared Browser',
  connect4: 'Connect Four',
  'color-clash': 'Color Clash',
  ludo: 'Ludo',
}

const APP_ACCENT = {
  connect4: 'var(--sys-strategy)',
  'color-clash': 'var(--sys-pink)',
  ludo: 'var(--sys-casual)',
}

export default function RoomSidebar({
  clientId,
  name,
  participants,
  activeApp,
  gameState,
  onNameChange,
  onBackHub,
  onRestart,
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(name)

  const turnPlayer = gameState?.players?.[gameState.turnIndex]
  const isMyTurn = turnPlayer?.clientId === clientId && !gameState?.winner

  const saveName = (event) => {
    event.preventDefault()
    const next = draft.trim()
    if (next) {
      onNameChange(next)
      setEditing(false)
    }
  }

  return (
    <div className="match-bar" style={{ '--sys': APP_ACCENT[activeApp] || 'var(--sys-hub)' }}>
      <div className="match-bar-left">
        <button type="button" className="match-back-btn" onClick={onBackHub}>
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Hub</span>
        </button>

        <span className="section-ribbon is-sm" style={{ '--sys': APP_ACCENT[activeApp] || 'var(--sys-hub)' }}>
          {APP_LABEL[activeApp] || 'Match'}
        </span>

        <span className={`match-turn-chip ${isMyTurn ? 'is-turn' : ''}`}>
          {gameState?.winner
            ? 'Complete'
            : turnPlayer
              ? isMyTurn
                ? 'Your turn'
                : `${turnPlayer.name}’s turn`
              : 'Starting…'}
        </span>
      </div>

      <div className="match-bar-center">
        {participants.slice(0, 6).map((person) => (
          <span
            key={person.clientId}
            className={`match-roster-chip ${turnPlayer?.clientId === person.clientId && !gameState?.winner ? 'is-active' : ''}`}
          >
            <i style={{ background: person.color }} aria-hidden="true" />
            <span>
              {person.name}
              {person.clientId === clientId ? ' (You)' : ''}
            </span>
            {person.clientId === clientId && !editing && (
              <button
                type="button"
                className="strip-edit-btn"
                onClick={() => {
                  setDraft(name)
                  setEditing(true)
                }}
                aria-label="Edit your display name"
              >
                <Pencil size={11} />
              </button>
            )}
          </span>
        ))}
        {editing && (
          <form className="strip-edit-form is-inline" onSubmit={saveName}>
            <input
              aria-label="Your display name"
              autoFocus
              maxLength={40}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <button type="submit" disabled={!draft.trim()} aria-label="Save">
              <Check size={12} />
            </button>
            <button type="button" onClick={() => setEditing(false)} aria-label="Cancel">
              <X size={12} />
            </button>
          </form>
        )}
      </div>

      <div className="match-bar-right">
        <button type="button" className="match-restart-btn" onClick={onRestart}>
          <RotateCcw size={13} aria-hidden="true" />
          <span>Restart</span>
        </button>
      </div>
    </div>
  )
}
