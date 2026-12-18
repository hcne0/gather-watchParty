import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Hyperbeam from '@hyperbeam/web'
import { ChevronLeft, ChevronRight, Maximize2, Volume2, Users, Pencil, LoaderCircle, Play, X, Clapperboard, ArrowUpRight } from 'lucide-react'
import './styles.css'

const SESSION_URL = '/.netlify/functions/session'
const PRESENCE_URL = '/.netlify/functions/presence'
const QUICK_LINKS = [
  { label: 'YouTube', url: 'https://www.youtube.com' },
  { label: 'Netflix', url: 'https://www.netflix.com' },
  { label: 'Google', url: 'https://www.google.com' },
]
const COLORS = ['#6366f1', '#a855f7', '#ec4899', '#f97316', '#14b8a6', '#3b82f6', '#84cc16', '#eab308']
const cleanCode = (value) => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
const avatarColor = (id) => { let hash = 0; for (const char of id) hash = ((hash << 5) - hash + char.charCodeAt(0)) | 0; return COLORS[Math.abs(hash) % COLORS.length] }
const delay = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds))

function App() {
  const initialRoom = cleanCode(new URLSearchParams(window.location.search).get('room'))
  const savedName = window.localStorage.getItem('cinema_user_name') || ''
  const [room, setRoom] = useState(initialRoom)
  const [name, setName] = useState(savedName)
  const [clientId] = useState(() => window.localStorage.getItem('cinema_client_id') || window.crypto.randomUUID())
  const [joined, setJoined] = useState(false)
  const [session, setSession] = useState(null)
  const [users, setUsers] = useState([])
  const [collapsed, setCollapsed] = useState(false)
  const [url, setUrl] = useState('')
  const [volume, setVolume] = useState(75)
  const [region, setRegion] = useState('AS')
  const [ublock, setUblock] = useState(true)
  const [playoutDelay, setPlayoutDelay] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [connectionError, setConnectionError] = useState('')
  const [sessionTimedOut, setSessionTimedOut] = useState(false)
  const [closingWarning, setClosingWarning] = useState(false)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [ending, setEnding] = useState(false)
  const mountRef = useRef(null)
  const browserRef = useRef(null)
  const stageRef = useRef(null)
  const leavingRef = useRef(false)
  const reconnectFallbackAttemptedRef = useRef(false)

  useEffect(() => { window.localStorage.setItem('cinema_client_id', clientId) }, [clientId])

  const openRoom = useCallback(async (requestedCode, requestedName = name) => {
    const cleanName = requestedName.trim()
    const code = cleanCode(requestedCode)
    if (!cleanName) { setError('Enter your name to continue.'); return }
    if (requestedCode && (code.length < 4 || code.length > 12)) { setError('Room codes must be 4-12 letters or numbers.'); return }
    leavingRef.current = false
    setBusy(true)
    setError('')
    setConnectionError('')
    setSessionTimedOut(false)
    try {
      let data
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const response = await fetch(SESSION_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(requestedCode ? { roomCode: code, region, ublock } : { region, ublock }),
        })
        data = await response.json().catch(() => ({}))
        if (response.ok) break
        if (attempt === 0 && [502, 504].includes(response.status)) {
          setError('Still waking up virtual browser...')
          await delay(2000)
          continue
        }
        throw new Error(`HTTP ${response.status}: ${data.error || response.statusText || 'Request failed'}`)
      }
      if (!data?.roomCode || !data.session_id || !data.embed_url) throw new Error('The room service returned an incomplete browser session.')
      setRoom(data.roomCode)
      setName(cleanName)
      window.localStorage.setItem('cinema_user_name', cleanName)
      window.history.replaceState({}, '', '?room=' + encodeURIComponent(data.roomCode))
      setSession(data)
      setJoined(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally { setBusy(false) }
  }, [name, region, ublock])

  useEffect(() => {
    if (initialRoom && savedName) openRoom(initialRoom, savedName)
    // Reconnect once on page load when both the link and saved name are available.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!joined || !room || sessionTimedOut) return undefined
    let active = true
    const heartbeat = async () => {
      if (!active || document.hidden) return
      try {
        const response = await fetch(PRESENCE_URL, {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ roomCode: room, clientId, name, color: avatarColor(clientId) }),
        })
        if (!response.ok) return
        const data = await response.json()
        if (active) setUsers(data.users || [])
      } catch { /* Presence can recover on the next heartbeat. */ }
    }
    const handleVisibilityChange = () => { if (!document.hidden) heartbeat() }
    const handlePageHide = () => {
      navigator.sendBeacon(PRESENCE_URL, JSON.stringify({ action: 'leave', roomCode: room, clientId }))
    }
    heartbeat()
    const timer = window.setInterval(heartbeat, 15000)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('pagehide', handlePageHide)
    return () => {
      active = false
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('pagehide', handlePageHide)
    }
  }, [joined, room, clientId, name, sessionTimedOut])

  useEffect(() => {
    if (!session?.embed_url || !mountRef.current || sessionTimedOut) return undefined
    let cancelled = false
    let instance
    setConnectionError('')
    setClosingWarning(false)
    Hyperbeam(mountRef.current, session.embed_url, {
      ...(session.admin_token ? { adminToken: session.admin_token } : {}),
      delegateKeyboard: true,
      volume: volume / 100,
      timeout: 15000,
      playoutDelay,
      onDisconnect: (event) => {
        if (cancelled || leavingRef.current) return
        if (event?.type === 'request') { void leaveRoom('Session ended'); return }
        if (event?.type === 'inactive' || event?.type === 'absolute') {
          setSessionTimedOut(true)
          setConnectionError('')
          setClosingWarning(false)
          void fetch(PRESENCE_URL, {
            method: 'DELETE', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ roomCode: room, clientId }),
          }).catch(() => {})
          return
        }
        setConnectionError('The shared browser disconnected.')
      },
      onCloseWarning: (event) => {
        if (!cancelled) setClosingWarning(Boolean(event?.deadline))
      },
      onConnectionStateChange: (event) => {
        if (cancelled) return
        if (event?.state === 'playing') {
          reconnectFallbackAttemptedRef.current = false
          setConnectionError('')
        } else if (event?.state === 'failed') {
          if (reconnectFallbackAttemptedRef.current) {
            reconnectFallbackAttemptedRef.current = false
            setConnectionError('Connection failed. Starting a new browser session...')
            void openRoom(room)
          } else {
            setConnectionError('The shared browser connection failed.')
          }
        }
      },
    }).then((browser) => {
      if (cancelled) { browser.destroy(); return }
      instance = browser
      browserRef.current = browser
      browser.volume = volume
      setConnectionError('')
    }).catch((error) => { if (!cancelled) console.error('Virtual browser failed to connect.', error) })
    return () => {
      cancelled = true
      try { instance?.destroy() } catch { /* Instance is already closed. */ }
      if (browserRef.current === instance) browserRef.current = null
    }
  }, [session, sessionTimedOut])

  useEffect(() => { if (browserRef.current) browserRef.current.volume = volume / 100 }, [volume])
  useEffect(() => { if (browserRef.current) browserRef.current.playoutDelay = playoutDelay }, [playoutDelay])

  useEffect(() => {
    if (!session || sessionTimedOut) return undefined
    const timer = window.setInterval(() => {
      if (!document.hidden) browserRef.current?.ping()
    }, 10 * 60 * 1000)
    return () => window.clearInterval(timer)
  }, [session, sessionTimedOut])

  const leaveRoom = useCallback(async (notice = '') => {
    leavingRef.current = true
    try {
      await fetch(PRESENCE_URL, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomCode: room, clientId }) })
    } catch { /* Leaving still clears the local room if presence is unavailable. */
    } finally {
      try { browserRef.current?.destroy() } catch { /* Instance is already closed. */ }
      browserRef.current = null
      setJoined(false); setSession(null); setUsers([]); setConfirmEnd(false); setRoom('')
      setError(notice); setConnectionError(''); setSessionTimedOut(false); setClosingWarning(false)
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [room, clientId])

  const createRoom = () => openRoom('')
  const joinRoom = (event) => { event.preventDefault(); openRoom(room) }
  const reconnectStream = () => {
    setConnectionError('Reconnecting stream...')
    const browser = browserRef.current
    if (!browser) { void openRoom(room); return }
    reconnectFallbackAttemptedRef.current = true
    try { browser.reconnect() } catch {
      reconnectFallbackAttemptedRef.current = false
      void openRoom(room)
    }
  }
  const startNewRoom = async () => {
    const currentName = name
    await leaveRoom()
    await openRoom('', currentName)
  }
  const keepWatching = () => {
    browserRef.current?.ping()
    setClosingWarning(false)
  }
  const navigate = async (destination) => {
    const target = /^https?:///i.test(destination) ? destination : 'https://' + destination
    try { await browserRef.current?.tabs?.update({ url: target }); setConnectionError('') }
    catch { setConnectionError('Could not open that address. Check the URL and try again.') }
  }
  const endSession = async () => {
    if (!session?.session_id || ending) return
    setEnding(true)
    try {
      const response = await fetch(SESSION_URL, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ session_id: session.session_id }) })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || 'Could not end the session.')
      await leaveRoom()
    } catch (err) { setConnectionError(err instanceof Error ? err.message : 'Could not end the session.') }
    finally { setEnding(false) }
  }

  if (!joined) return <main className="entry-screen"><section className="entry-card">
    <div className="brand-lockup"><span className="brand-icon"><Clapperboard size={16}/></span><span>Gather</span></div>
    <p className="entry-subtitle">A shared browser for watching together.</p>
    {room && <><span className="field-label">ROOM CODE</span><div className="room-code-display">{room}</div></>}
    <label className="field-label" htmlFor="name">YOUR NAME</label>
    <input id="name" autoComplete="name" placeholder="Enter your name" value={name} onChange={(event) => setName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && room) openRoom(room) }} />
    {error && <p className="form-error" role="alert">{error}</p>}
    {room ? <button className="primary-button" onClick={() => openRoom(room)} disabled={busy}>{busy ? <LoaderCircle className="spin" size={17}/> : <Play size={16}/>}Join Room</button> : <>
      <div className="room-options">
        <span className="field-label">BROWSER REGION</span>
        <div className="region-toggle" role="group" aria-label="Browser region">
          {[['AS', 'Asia'], ['EU', 'Europe'], ['NA', 'US']].map(([value, label]) => <button key={value} type="button" className={region === value ? 'selected' : ''} aria-pressed={region === value} onClick={() => setRegion(value)}>{label} <small>({value})</small></button>)}
        </div>
        <button type="button" className="option-toggle" aria-pressed={ublock} onClick={() => setUblock(!ublock)}><span>Ad Blocker (uBlock)</span><strong>{ublock ? 'On' : 'Off'}</strong></button>
      </div>
      <button className="primary-button" onClick={createRoom} disabled={busy}>{busy ? <LoaderCircle className="spin" size={17}/> : <Play size={16}/>}Create Room</button>
      <div className="or-divider"><span>OR JOIN AN EXISTING ROOM</span></div>
      <form className="join-form" onSubmit={joinRoom}><input aria-label="Room code" placeholder="Enter room code" value={room} onChange={(event) => setRoom(cleanCode(event.target.value))}/><button disabled={busy || room.length < 4}>Join</button></form>
    </>}
    <p className="entry-footnote">No account required - share your room link</p>
  </section></main>

  return <main className="app-shell">
    {!collapsed && <aside className="sidebar">
      <header className="sidebar-header"><div className="brand-lockup"><span className="brand-icon"><Clapperboard size={15}/></span><span>Gather</span><i className="connection-dot" title="Room connection active"/></div><button className="icon-button" aria-label="Collapse sidebar" onClick={() => setCollapsed(true)}><ChevronLeft size={18}/></button></header>
      <div className="room-code-block"><span>ROOM CODE</span><strong>{room}</strong></div>
      <section className="participants"><h2><Users size={15}/>In this room <span>{users.length}</span></h2>{users.length ? users.map((user) => <div className="participant" key={user.clientId}><span className="avatar" style={{ '--avatar-color': user.color || avatarColor(user.clientId) }}>{(user.name || '?').slice(0, 1).toUpperCase()}<i/></span><span className="participant-name">{user.name}{user.clientId === clientId && <small> (You)</small>}</span></div>) : <p className="empty-presence">Connecting participants...</p>}
        <button className="edit-name" onClick={() => { const next = window.prompt('Your name', name); if (next?.trim()) { setName(next.trim()); window.localStorage.setItem('cinema_user_name', next.trim()) } }}><Pencil size={13}/>Edit name</button>
      </section>
      <section className="navigation"><h2>Browser</h2><form className="url-form" onSubmit={(event) => { event.preventDefault(); navigate(url) }}><input aria-label="Website URL" placeholder="Enter website URL..." value={url} onChange={(event) => setUrl(event.target.value)}/><button type="submit">Go</button></form><h3>Quick launch</h3>{QUICK_LINKS.map((link) => <button className="quick-link" key={link.label} onClick={() => navigate(link.url)}>{link.label}<ArrowUpRight size={14}/></button>)}</section>
      <section className="controls"><h2>Playback</h2><label className="volume-row"><Volume2 size={16}/><input aria-label="Volume" type="range" min="0" max="100" step="1" value={volume} onChange={(event) => setVolume(Number(event.target.value))}/><span>{volume}%</span></label><button className="control-button" onClick={reconnectStream}>Reconnect</button><button className="control-button" aria-pressed={playoutDelay} onClick={() => setPlayoutDelay(!playoutDelay)}>Smooth Mode <span>{playoutDelay ? 'On' : 'Off'}</span></button><button className="fullscreen-button" onClick={() => stageRef.current?.requestFullscreen()}><Maximize2 size={15}/>Fullscreen</button></section>
      <footer className="sidebar-footer"><button className="leave-button" onClick={() => leaveRoom()}>Leave Room</button><button className="end-button" onClick={() => setConfirmEnd(true)}><X size={15}/>End Session</button></footer>
    </aside>}
    <section className="browser-stage" ref={stageRef} aria-label="Shared browser">
      {collapsed && <button className="reopen-button" aria-label="Open sidebar" onClick={() => setCollapsed(false)}><ChevronRight size={18}/></button>}
      <div className="browser-mount" ref={mountRef}/>
      {connectionError && !sessionTimedOut && <div className="connection-error" role="status"><span>{connectionError}</span><button onClick={reconnectStream}>Reconnect Stream</button></div>}
      {closingWarning && !sessionTimedOut && <div className="closing-warning" role="status"><span>Room closing soon due to inactivity</span><button onClick={keepWatching}>Keep Watching</button></div>}
      {sessionTimedOut && <div className="timeout-card" role="alert"><h2>Session timed out</h2><p>The shared browser closed after a timeout.</p><button className="primary-button" onClick={startNewRoom}>Start New Room</button></div>}
      {confirmEnd && <div className="modal-backdrop"><section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="end-heading"><button className="close-modal" aria-label="Close" onClick={() => setConfirmEnd(false)}><X size={17}/></button><h2 id="end-heading">End this session?</h2><p>This will close the shared browser for everyone in the room.</p><div><button onClick={() => setConfirmEnd(false)} disabled={ending}>Cancel</button><button className="end-button" onClick={endSession} disabled={ending}>{ending ? <LoaderCircle className="spin" size={15}/> : <X size={15}/>}End Session</button></div></section></div>}
    </section>
  </main>
}

createRoot(document.getElementById('root')).render(<App />)
