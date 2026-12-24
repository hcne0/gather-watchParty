import React, { useState } from 'react'
import { ArrowRight, Check, Copy, LoaderCircle, Pencil, Play, ShieldCheck, X } from 'lucide-react'

export default function RoomBar({
  joined,
  roomCode,
  clientId,
  name,
  setName,
  inviteCode,
  entryCode,
  setEntryCode,
  entryError,
  setEntryError,
  entryBusy,
  onCreateRoom,
  onJoinRoom,
  participants,
  region,
  setRegion,
  ublock,
  setUblock,
  onNameChange,
  onLeave,
  cleanCode,
  roomPanelRef,
  nameInputRef,
  codeInputRef,
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(name)
  const [copied, setCopied] = useState(false)

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* Clipboard may be unavailable on insecure origins. */
    }
  }

  const saveName = (event) => {
    event.preventDefault()
    const next = draft.trim()
    if (next) {
      onNameChange(next)
      setEditing(false)
    }
  }

  if (!joined) {
    return (
      <section className="room-strip" id="room-access" ref={roomPanelRef} aria-label="Create or join a room">
        <div className="room-strip-badge">
          <span className="room-strip-kicker">NO ACCOUNTS · INSTANT ACCESS</span>
          <h2>{inviteCode ? `Join Room ${inviteCode}` : 'Enter a private room'}</h2>
          <p>
            {inviteCode
              ? 'Enter your name below to accept this room invite.'
              : 'Create a 6-character room code or paste a friend’s code to play together.'}
          </p>
        </div>

        <div className="room-strip-terminal">
          <div className="terminal-inputs">
            <label className="terminal-field">
              <span>Your Name</span>
              <input
                ref={nameInputRef}
                id="entry-name"
                name="displayName"
                autoComplete="name"
                maxLength={40}
                placeholder="Enter your name"
                value={name}
                aria-invalid={Boolean(entryError && !name.trim())}
                onChange={(event) => {
                  setName(event.target.value)
                  setEntryError('')
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !entryBusy) {
                    if (inviteCode) onJoinRoom(inviteCode)
                    else onCreateRoom()
                  }
                }}
              />
            </label>

            {inviteCode ? (
              <button
                type="button"
                className="terminal-btn-yellow"
                disabled={entryBusy}
                onClick={() => onJoinRoom(inviteCode)}
              >
                {entryBusy ? <LoaderCircle className="spin" size={14} /> : <ArrowRight size={14} />}
                <span>Join {inviteCode}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="terminal-btn-yellow"
                  disabled={entryBusy}
                  onClick={onCreateRoom}
                >
                  {entryBusy ? <LoaderCircle className="spin" size={14} /> : <Play size={13} fill="currentColor" />}
                  <span>Create Room</span>
                </button>

                <form
                  className="terminal-join-form"
                  onSubmit={(event) => {
                    event.preventDefault()
                    onJoinRoom(entryCode)
                  }}
                >
                  <input
                    ref={codeInputRef}
                    name="roomCode"
                    aria-label="Room code"
                    placeholder="CODE"
                    maxLength={6}
                    spellCheck={false}
                    autoComplete="off"
                    value={entryCode}
                    onChange={(event) => {
                      setEntryCode(cleanCode(event.target.value))
                      setEntryError('')
                    }}
                  />
                  <button type="submit" className="terminal-btn-white" disabled={entryBusy}>
                    Join
                  </button>
                </form>
              </>
            )}
          </div>
          {entryError && (
            <p className="terminal-error" role="alert">
              {entryError}
            </p>
          )}
        </div>
      </section>
    )
  }

  return (
    <section className="room-strip is-joined" aria-label="Active room details and browser settings">
      <div className="room-strip-badge">
        <span className="room-strip-kicker">
          ACTIVE ROOM · <strong translate="no">{roomCode}</strong>
        </span>
        <div className="strip-members">
          {participants.length ? (
            participants.map((person) => (
              <span key={person.clientId} className="strip-member-chip">
                <i style={{ background: person.color }} aria-hidden="true" />
                <span>
                  {person.name}
                  {person.clientId === clientId && <small> You</small>}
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
            ))
          ) : (
            <span className="strip-empty">Waiting for players…</span>
          )}
        </div>

        {editing && (
          <form className="strip-edit-form" onSubmit={saveName}>
            <input
              aria-label="Your display name"
              autoFocus
              maxLength={40}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <button type="submit" disabled={!draft.trim()}>
              <Check size={12} /> Save
            </button>
            <button type="button" onClick={() => setEditing(false)} aria-label="Cancel">
              <X size={12} />
            </button>
          </form>
        )}
      </div>

      <div className="room-strip-terminal is-prefs">
        <div className="prefs-inline">
          <label className="pref-select-wrap">
            <span>
              <ShieldCheck size={12} aria-hidden="true" /> Region
            </span>
            <select
              value={region}
              onChange={(event) => setRegion(event.target.value)}
              aria-label="Browser region"
            >
              <option value="AS">Asia (AS)</option>
              <option value="EU">Europe (EU)</option>
              <option value="NA">US (NA)</option>
            </select>
          </label>

          <button
            type="button"
            className={`pref-toggle-btn ${ublock ? 'is-on' : ''}`}
            aria-pressed={ublock}
            onClick={() => setUblock(!ublock)}
          >
            uBlock: {ublock ? 'ON' : 'OFF'}
          </button>

          <button type="button" className="terminal-btn-yellow" onClick={copyInvite}>
            {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
            <span>{copied ? 'Copied' : 'Copy Invite'}</span>
          </button>

          <button type="button" className="terminal-btn-ghost" onClick={onLeave}>
            Leave
          </button>
        </div>
      </div>
    </section>
  )
}
