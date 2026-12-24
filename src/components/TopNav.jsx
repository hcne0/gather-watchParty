import React, { useEffect, useState } from 'react'
import { Check, Clapperboard, Copy, Gamepad2, LayoutGrid, LogOut, Menu, MonitorPlay, Users, X } from 'lucide-react'

const ACTIVE_COLOR = {
  hub: 'var(--g-accent)',
  browser: 'var(--g-cat-browser)',
  connect4: 'var(--g-cat-connect4)',
  'color-clash': 'var(--g-cat-color)',
  ludo: 'var(--g-cat-ludo)',
}

export default function TopNav({
  roomCode,
  participantCount,
  activeApp,
  selectedCategory,
  hasError,
  busy,
  onGoHub,
  onGoGames,
  onGoBrowser,
  onLeave,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const isGame = ['connect4', 'color-clash', 'ludo'].includes(activeApp)
  const navActive = activeApp === 'browser' ? 'browser' : isGame || (activeApp === 'hub' && selectedCategory === 'multiplayer') ? 'games' : 'hub'
  const headerAccent = ACTIVE_COLOR[activeApp] || 'var(--g-accent)'

  useEffect(() => {
    setMenuOpen(false)
  }, [activeApp, selectedCategory])

  useEffect(() => {
    if (!menuOpen) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* Clipboard may be unavailable on insecure origins. */
    }
  }

  const runNav = (action) => {
    setMenuOpen(false)
    action()
  }

  return (
    <header className="top-nav" style={{ '--nav-accent': headerAccent }}>
      <div className="top-nav-inner">
        <div className="top-nav-left">
          <button
            type="button"
            className="nav-menu-toggle"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>

          <button
            type="button"
            className="nav-brand"
            onClick={() => runNav(onGoHub)}
            aria-label="Gather Activity Hub"
          >
            <span className="nav-brand-mark" aria-hidden="true">
              <Clapperboard size={16} />
            </span>
            <span className="nav-brand-word">GATHER</span>
          </button>

          <nav className="nav-tabs" aria-label="Primary navigation">
            <button
              type="button"
              className="nav-tab"
              data-accent="hub"
              aria-current={navActive === 'hub' ? 'page' : undefined}
              disabled={busy && activeApp !== 'hub'}
              onClick={() => runNav(onGoHub)}
            >
              <LayoutGrid size={14} aria-hidden="true" />
              <span>Activity Hub</span>
            </button>

            <button
              type="button"
              className="nav-tab"
              data-accent="browser"
              aria-current={navActive === 'browser' ? 'page' : undefined}
              disabled={busy && activeApp !== 'browser'}
              onClick={() => runNav(onGoBrowser)}
            >
              <MonitorPlay size={14} aria-hidden="true" />
              <span>Watch Party</span>
            </button>

            <button
              type="button"
              className="nav-tab"
              data-accent="games"
              aria-current={navActive === 'games' ? 'page' : undefined}
              disabled={busy && !isGame && activeApp !== 'hub'}
              onClick={() => runNav(onGoGames)}
            >
              <Gamepad2 size={14} aria-hidden="true" />
              <span>Multiplayer Games</span>
            </button>
          </nav>
        </div>

        <div className="top-nav-right">
          <div className="nav-room-pill" title={hasError ? 'Connection issue detected' : 'Room connected'}>
            <span className={`nav-status-dot ${hasError ? 'is-error' : ''}`} aria-hidden="true" />
            <span className="nav-room-label">ROOM</span>
            <strong className="nav-room-code" translate="no">{roomCode}</strong>
            <span className="nav-room-divider" aria-hidden="true" />
            <span className="nav-room-count" aria-label={`${participantCount} ${participantCount === 1 ? 'person' : 'people'} in room`}>
              <Users size={13} aria-hidden="true" />
              {participantCount}
            </span>
          </div>

          <button
            type="button"
            className={`nav-invite-btn ${copied ? 'is-copied' : ''}`}
            onClick={copyInvite}
            aria-label={copied ? 'Invite link copied' : 'Copy room invite link'}
          >
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span aria-live="polite">{copied ? 'Copied' : 'Invite'}</span>
          </button>

          <button
            type="button"
            className="nav-leave-btn"
            onClick={onLeave}
            aria-label="Leave room"
            title="Leave room"
          >
            <LogOut size={14} aria-hidden="true" />
            <span>Leave</span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-nav-drawer" id="mobile-nav-drawer">
          <nav className="mobile-nav-links" aria-label="Mobile navigation">
            <button
              type="button"
              className="mobile-nav-link"
              aria-current={navActive === 'hub' ? 'page' : undefined}
              onClick={() => runNav(onGoHub)}
            >
              <LayoutGrid size={16} aria-hidden="true" />
              <span>Activity Hub</span>
            </button>
            <button
              type="button"
              className="mobile-nav-link"
              aria-current={navActive === 'browser' ? 'page' : undefined}
              onClick={() => runNav(onGoBrowser)}
            >
              <MonitorPlay size={16} aria-hidden="true" />
              <span>Watch Party / Browser</span>
            </button>
            <button
              type="button"
              className="mobile-nav-link"
              aria-current={navActive === 'games' ? 'page' : undefined}
              onClick={() => runNav(onGoGames)}
            >
              <Gamepad2 size={16} aria-hidden="true" />
              <span>Multiplayer Games</span>
            </button>
          </nav>

          <div className="mobile-nav-meta">
            <div className="mobile-room-info">
              <span className={`nav-status-dot ${hasError ? 'is-error' : ''}`} aria-hidden="true" />
              <span>Room</span>
              <strong translate="no">{roomCode}</strong>
              <span className="mobile-room-count">
                <Users size={13} aria-hidden="true" />
                {participantCount}
              </span>
            </div>
            <div className="mobile-nav-actions">
              <button type="button" className={`nav-invite-btn ${copied ? 'is-copied' : ''}`} onClick={copyInvite}>
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                <span>{copied ? 'Copied' : 'Copy Invite'}</span>
              </button>
              <button type="button" className="nav-leave-btn is-mobile" onClick={() => runNav(onLeave)}>
                <LogOut size={14} aria-hidden="true" />
                <span>Leave Room</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
