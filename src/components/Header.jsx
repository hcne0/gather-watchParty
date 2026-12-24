import React, { useEffect, useRef, useState } from 'react'
import { Check, Clapperboard, Copy, Gamepad2, Home, LogOut, Menu, MonitorPlay, Search, Shuffle, X } from 'lucide-react'

const SYS_ACCENT = {
  hub: 'var(--sys-hub)',
  browser: 'var(--sys-watch)',
  connect4: 'var(--sys-strategy)',
  'color-clash': 'var(--sys-pink)',
  ludo: 'var(--sys-casual)',
}

export default function Header({
  joined,
  roomCode,
  participantCount,
  activeApp,
  selectedCategory,
  searchQuery,
  onSearchChange,
  hasError,
  busy,
  onGoHome,
  onGoWatch,
  onGoGames,
  onOpenCreate,
  onLeave,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const searchRef = useRef(null)

  const isGame = ['connect4', 'color-clash', 'ludo'].includes(activeApp)
  const navActive =
    activeApp === 'browser'
      ? 'watch'
      : isGame || (activeApp === 'hub' && selectedCategory === 'multiplayer')
        ? 'games'
        : 'home'

  const singleAccent = joined && activeApp !== 'hub' ? SYS_ACCENT[activeApp] : null

  useEffect(() => {
    setMenuOpen(false)
  }, [activeApp, selectedCategory, joined])

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') {
        if (menuOpen) setMenuOpen(false)
        else if (document.activeElement === searchRef.current && searchQuery) onSearchChange('')
      }
      if (
        event.key === '/' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        activeApp === 'hub' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '')
      ) {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeApp, menuOpen, onSearchChange, searchQuery])

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* Clipboard may be unavailable on insecure origins. */
    }
  }

  const runNav = (fn) => {
    setMenuOpen(false)
    fn()
  }

  return (
    <header
      className={`site-header ${singleAccent ? 'has-single-accent' : ''}`}
      style={singleAccent ? { '--header-accent': singleAccent } : undefined}
    >
      <div className="site-header-inner">
        <div className="site-header-left">
          <button
            type="button"
            className="hdr-menu-btn"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="gather-mobile-drawer"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <button
            type="button"
            className="hdr-brand"
            onClick={() => runNav(onGoHome)}
            aria-label="Gather home"
          >
            <span className="hdr-brand-mark" aria-hidden="true">
              <Clapperboard size={18} />
            </span>
            <span className="hdr-brand-text">
              <strong>GATHER</strong>
              <small>ROOM HUB</small>
            </span>
          </button>

          <nav className="hdr-tabs" aria-label="Main navigation">
            <button
              type="button"
              className="hdr-tab"
              style={{ '--tab-sys': 'var(--sys-hub)' }}
              aria-current={navActive === 'home' ? 'page' : undefined}
              disabled={busy && activeApp !== 'hub'}
              onClick={() => runNav(onGoHome)}
            >
              <Home size={13} aria-hidden="true" />
              <span>{joined ? 'Activity Hub' : 'Home'}</span>
            </button>

            <button
              type="button"
              className="hdr-tab"
              style={{ '--tab-sys': 'var(--sys-watch)' }}
              aria-current={navActive === 'watch' ? 'page' : undefined}
              disabled={busy && activeApp !== 'browser'}
              onClick={() => runNav(onGoWatch)}
            >
              <MonitorPlay size={13} aria-hidden="true" />
              <span>Watch Party</span>
            </button>

            <button
              type="button"
              className="hdr-tab"
              style={{ '--tab-sys': 'var(--sys-strategy)' }}
              aria-current={navActive === 'games' ? 'page' : undefined}
              disabled={busy && !isGame && activeApp !== 'hub'}
              onClick={() => runNav(onGoGames)}
            >
              <Gamepad2 size={13} aria-hidden="true" />
              <span>Games</span>
            </button>
          </nav>
        </div>

        <div className="site-header-right">
          {activeApp === 'hub' && (
            <form
              className="hdr-search"
              role="search"
              onSubmit={(event) => {
                event.preventDefault()
                searchRef.current?.focus()
              }}
            >
              <Search size={15} className="hdr-search-icon" aria-hidden="true" />
              <input
                ref={searchRef}
                type="search"
                aria-label="Search Gather activities"
                placeholder="Search 4 activities"
                value={searchQuery}
                onChange={(event) => onSearchChange(event.target.value)}
              />
              {searchQuery ? (
                <button
                  type="button"
                  className="hdr-search-clear"
                  aria-label="Clear search"
                  onClick={() => onSearchChange('')}
                >
                  <X size={13} />
                </button>
              ) : (
                <kbd className="hdr-search-kbd" aria-hidden="true">/</kbd>
              )}
            </form>
          )}

          {joined ? (
            <div className="hdr-room-controls">
              <div className="hdr-room-badge" title={hasError ? 'Connection interrupted' : 'Connected'}>
                <i className={hasError ? 'is-err' : ''} aria-hidden="true" />
                <strong translate="no">{roomCode}</strong>
                <span>{participantCount}</span>
              </div>
              <button
                type="button"
                className={`hdr-yellow-btn ${copied ? 'is-copied' : ''}`}
                onClick={copyInvite}
              >
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                <span>{copied ? 'Copied!' : 'Invite'}</span>
              </button>
              <button
                type="button"
                className="hdr-leave-btn"
                onClick={onLeave}
                aria-label="Leave room"
                title="Leave room"
              >
                <LogOut size={15} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button type="button" className="hdr-yellow-btn" onClick={onOpenCreate}>
              <Shuffle size={14} aria-hidden="true" />
              <span>Create Room</span>
            </button>
          )}
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-drawer" id="gather-mobile-drawer">
          {activeApp === 'hub' && (
            <label className="mobile-search">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search 4 activities"
                aria-label="Search Gather activities"
                value={searchQuery}
                onChange={(event) => onSearchChange(event.target.value)}
              />
            </label>
          )}

          <nav className="mobile-drawer-links" aria-label="Mobile navigation">
            <button
              type="button"
              aria-current={navActive === 'home' ? 'page' : undefined}
              onClick={() => runNav(onGoHome)}
            >
              <Home size={16} aria-hidden="true" />
              <span>{joined ? 'Activity Hub' : 'Home'}</span>
            </button>
            <button
              type="button"
              aria-current={navActive === 'watch' ? 'page' : undefined}
              onClick={() => runNav(onGoWatch)}
            >
              <MonitorPlay size={16} aria-hidden="true" />
              <span>Watch Party</span>
            </button>
            <button
              type="button"
              aria-current={navActive === 'games' ? 'page' : undefined}
              onClick={() => runNav(onGoGames)}
            >
              <Gamepad2 size={16} aria-hidden="true" />
              <span>Multiplayer Games</span>
            </button>
          </nav>

          <div className="mobile-drawer-actions">
            {joined ? (
              <>
                <button type="button" className="hdr-yellow-btn" onClick={copyInvite}>
                  {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  <span>{copied ? 'Copied!' : `Invite · ${roomCode}`}</span>
                </button>
                <button type="button" className="drawer-leave-btn" onClick={() => runNav(onLeave)}>
                  <LogOut size={14} aria-hidden="true" />
                  <span>Leave Room</span>
                </button>
              </>
            ) : (
              <button type="button" className="hdr-yellow-btn" onClick={() => runNav(onOpenCreate)}>
                <Shuffle size={14} aria-hidden="true" />
                <span>Create a Room</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
