import React, { useState } from 'react'
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Clapperboard, Copy, Maximize2, Pencil, Volume2, X } from 'lucide-react'

const APP_LABEL = { hub: 'Activity Hub', browser: 'Virtual Browser', connect4: 'Connect Four', 'color-clash': 'Color Clash', ludo: 'Ludo' }

export default function RoomSidebar({ roomCode, clientId, name, participants, activeApp, gameState, collapsed, onCollapse, onNameChange, onLeave, onBackHub, onRestart, browser }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(name)
  const [copied, setCopied] = useState(false)
  const saveName = () => {
    const next = draft.trim()
    if (next) { onNameChange(next); setEditing(false) }
  }
  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch { /* Clipboard may be unavailable on insecure origins. */ }
  }
  const turnPlayer = gameState?.players?.[gameState.turnIndex]
  const isGame = ['connect4', 'color-clash', 'ludo'].includes(activeApp)

  return <aside className={`room-sidebar ${collapsed ? 'room-sidebar-collapsed' : ''}`}>
    <header className="room-sidebar-header"><div className="room-brand"><span className="room-brand-mark"><Clapperboard size={15}/></span>{!collapsed && <><span>Gather</span><i className="room-live-dot" title="Live room connection"/></>}</div><button className="sidebar-collapse-button" onClick={onCollapse} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{collapsed ? <ChevronRight size={18}/> : <ChevronLeft size={18}/>}</button></header>
    {!collapsed && <>
      <section className="invite-box"><div><span className="side-overline">ROOM INVITE</span><strong className="invite-code" translate="no">{roomCode}</strong></div><button className={`invite-copy ${copied ? 'copied' : ''}`} onClick={copyInvite} aria-label={copied ? 'Invite link copied' : 'Copy invite link'}>{copied ? <Check size={16}/> : <Copy size={15}/>}<span aria-live="polite">{copied ? 'Copied' : 'Copy link'}</span></button></section>
      <section className="room-side-section participants-section"><div className="side-section-heading"><h2>In this room</h2><span className="participant-count">{participants.length}</span></div><div className="room-participants">{participants.length ? participants.map((person) => <div className="room-person" key={person.clientId}><span className="room-avatar" style={{ '--avatar-color': person.color }}>{person.name.slice(0, 1).toUpperCase()}<i/></span><span className="room-person-name">{person.name}{person.clientId === clientId && <small> You</small>}</span>{person.clientId === clientId && !editing && <button className="edit-inline-button" onClick={() => { setDraft(name); setEditing(true) }} aria-label="Edit your name"><Pencil size={13}/></button>}</div>) : <p className="room-empty">Waiting for someone to arrive…</p>}
        {editing && <form className="inline-name-edit" onSubmit={(event) => { event.preventDefault(); saveName() }}><input aria-label="Your name" autoFocus maxLength={40} value={draft} onChange={(event) => setDraft(event.target.value)}/><button type="submit" disabled={!draft.trim()}>Save</button><button type="button" onClick={() => setEditing(false)} aria-label="Cancel name edit"><X size={14}/></button></form>}
      </div></section>
      <section className="room-side-section active-controls"><div className="side-section-heading"><h2>Active activity</h2><span className="active-activity-dot"/></div>
        {activeApp === 'hub' && <div className="activity-status-card"><span className="activity-status-icon"><Clapperboard size={16}/></span><div><strong>Pick something together</strong><p>Watch or play in the room hub.</p></div></div>}
        {activeApp === 'browser' && <div className="sidebar-browser-controls"><span className="active-app-name">{APP_LABEL.browser}</span><form className="sidebar-url-form" onSubmit={(event) => { event.preventDefault(); browser.navigate() }}><input aria-label="Website URL" placeholder="Enter website URL…" value={browser.url} onChange={(event) => browser.setUrl(event.target.value)}/><button>Go</button></form><span className="side-overline">QUICK LAUNCH</span>{browser.quickLinks.map((link) => <button className="sidebar-quick-link" key={link.label} onClick={() => browser.navigate(link.url)}>{link.label}<span aria-hidden="true">↗</span></button>)}<span className="side-overline playback-label">PLAYBACK</span><label className="sidebar-volume"><Volume2 size={15}/><input type="range" min="0" max="100" value={browser.volume} aria-label="Browser volume" onChange={(event) => browser.setVolume(Number(event.target.value))}/><small>{browser.volume}%</small></label><button className="sidebar-control-row" aria-pressed={browser.smooth} onClick={() => browser.setSmooth(!browser.smooth)}>Smooth Mode <strong>{browser.smooth ? 'On' : 'Off'}</strong></button><button className="sidebar-control-row" onClick={browser.reconnect}>Reconnect stream</button><button className="sidebar-control-row" onClick={browser.fullscreen}><Maximize2 size={14}/>Fullscreen</button><button className="return-hub-button" onClick={onBackHub}><ArrowLeft size={14}/>Close Browser &amp; Return to Hub</button></div>}
        {isGame && <div className="sidebar-game-controls"><span className="active-app-name">{APP_LABEL[activeApp]}</span><p>{gameState?.winner ? 'Match complete' : turnPlayer ? `${turnPlayer.name}${turnPlayer.clientId === clientId ? ' · your turn' : ' · playing'}` : 'Starting match…'}</p><button className="sidebar-control-row" onClick={onRestart}><span>Restart Match</span><span>↻</span></button><button className="return-hub-button" onClick={onBackHub}><ArrowLeft size={14}/>Back to Hub</button></div>}
      </section>
      <footer className="room-sidebar-footer"><span className="sidebar-footer-note">Private room · Gather</span><button className="leave-room-button" onClick={onLeave}><ArrowLeft size={15}/>Leave Room</button></footer>
    </>}
  </aside>
}
