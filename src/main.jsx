import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Hyperbeam from '@hyperbeam/web'
import { ArrowRight, LoaderCircle, Play, Users } from 'lucide-react'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import BrowserToolbar from './components/BrowserToolbar.jsx'
import RoomSidebar from './RoomSidebar.jsx'
import RoomLauncher from './RoomLauncher.jsx'
import ConnectFour from './games/ConnectFour.jsx'
import ColorClash from './games/ColorClash.jsx'
import Ludo from './games/Ludo.jsx'
import Dialog from './components/Dialog.jsx'
import './tokens.css'
import './styles.css'
import './room.css'
import './game-overrides.css'
import './ui-polish.css'

const ROOM_STATE_URL = '/.netlify/functions/room-state'
const SESSION_URL = '/.netlify/functions/session'
const QUICK_LINKS = [
  { label: 'YouTube', url: 'https://www.youtube.com' },
  { label: 'Netflix', url: 'https://www.netflix.com' },
  { label: 'Google', url: 'https://www.google.com' },
]
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const cleanCode = (value) => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
const avatarColor = (id) => {
  let hash = 0
  for (const char of id) hash = ((hash << 5) - hash + char.charCodeAt(0)) | 0
  return ['#f2554c', '#3cb4f4', '#facc15', '#31d17b', '#a288f4', '#f472b6'][Math.abs(hash) % 6]
}
const createRoomCode = () =>
  Array.from(window.crypto.getRandomValues(new Uint8Array(6)), (value) => CODE_ALPHABET[value % CODE_ALPHABET.length]).join('')
const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms))

function App() {
  const initialCode = useMemo(() => cleanCode(new URLSearchParams(window.location.search).get('room')), [])
  const [clientId] = useState(() => window.localStorage.getItem('cinema_client_id') || window.crypto.randomUUID())
  const [name, setName] = useState(() => window.localStorage.getItem('cinema_user_name') || '')
  const [roomCode, setRoomCode] = useState(initialCode)
  const [inviteCode, setInviteCode] = useState(initialCode)
  const [entryCode, setEntryCode] = useState('')
  const [joined, setJoined] = useState(() => Boolean(initialCode && window.localStorage.getItem('cinema_user_name')))
  const [roomState, setRoomState] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [region, setRegion] = useState('AS')
  const [ublock, setUblock] = useState(true)
  const [entryBusy, setEntryBusy] = useState(false)
  const [activityBusy, setActivityBusy] = useState(false)
  const [actionBusy, setActionBusy] = useState(false)
  const [entryError, setEntryError] = useState('')
  const [roomError, setRoomError] = useState('')
  const [editingVolume, setEditingVolume] = useState(75)
  const [smooth, setSmooth] = useState(true)
  const [url, setUrl] = useState('')
  const [session, setSession] = useState(null)
  const [sessionTimedOut, setSessionTimedOut] = useState(false)
  const [closingWarning, setClosingWarning] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [inviteModalOpen, setInviteModalOpen] = useState(() => Boolean(initialCode && !window.localStorage.getItem('cinema_user_name')))
  const [roomModalMode, setRoomModalMode] = useState(() => (initialCode ? 'invite' : 'create'))
  const [closingBrowser, setClosingBrowser] = useState(false)

  const browserMountRef = useRef(null)
  const browserRef = useRef(null)
  const stageRef = useRef(null)
  const launchRef = useRef(false)
  const reconnectFallbackRef = useRef(false)
  const leavingRef = useRef(false)
  const roomPanelRef = useRef(null)
  const nameInputRef = useRef(null)
  const codeInputRef = useRef(null)
  const volumeRef = useRef(editingVolume)
  const smoothRef = useRef(smooth)
  volumeRef.current = editingVolume
  smoothRef.current = smooth

  const activeApp = joined ? roomState?.activeApp || 'hub' : 'hub'
  const participants = roomState?.participants || []
  const gameState = roomState?.gameState || null
  const isGame = joined && ['connect4', 'color-clash', 'ludo'].includes(activeApp)

  useEffect(() => {
    window.localStorage.setItem('cinema_client_id', clientId)
  }, [clientId])

  useEffect(() => {
    if (roomState?.browserConfig?.region) setRegion(roomState.browserConfig.region)
    if (typeof roomState?.browserConfig?.ublock === 'boolean') setUblock(roomState.browserConfig.ublock)
  }, [roomState?.browserConfig?.region, roomState?.browserConfig?.ublock])

  const roomRequest = useCallback(async (payload, { silent = false } = {}) => {
    const response = await fetch(ROOM_STATE_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ roomCode, clientId, ...payload }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      const error = new Error(data.error || `Room sync failed (HTTP ${response.status}).`)
      if (!silent) setRoomError(error.message)
      throw error
    }
    if (!leavingRef.current) setRoomState(data.room)
    if (!silent) setRoomError('')
    return data.room
  }, [clientId, roomCode])

  const enterRoom = useCallback(async (rawCode, requestedName = name) => {
    const code = cleanCode(rawCode)
    const cleanName = requestedName.trim()
    if (code.length !== 6) {
      setEntryError('Room codes have 6 characters.')
      return
    }
    if (!cleanName) {
      setEntryError('Enter your name to continue.')
      return
    }
    setEntryBusy(true)
    setEntryError('')
    setRoomCode(code)
    setName(cleanName)
    window.localStorage.setItem('cinema_user_name', cleanName)
    window.history.replaceState({}, '', `?room=${encodeURIComponent(code)}`)
    try {
      const response = await fetch(ROOM_STATE_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'sync', roomCode: code, clientId, name: cleanName, color: avatarColor(clientId) }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || `Could not join room (HTTP ${response.status}).`)
      leavingRef.current = false
      setInviteCode('')
      setInviteModalOpen(false)
      setRoomState(data.room)
      setJoined(true)
      window.scrollTo({ top: 0, behavior: 'auto' })
    } catch (error) {
      window.history.replaceState({}, '', window.location.pathname)
      setJoined(false)
      setEntryError(error instanceof Error ? error.message : 'Could not join the room.')
    } finally {
      setEntryBusy(false)
    }
  }, [clientId, name])

  useEffect(() => {
    if (initialCode && window.localStorage.getItem('cinema_user_name')) {
      void enterRoom(initialCode, window.localStorage.getItem('cinema_user_name'))
    }
    // Initial invite links auto-rejoin only when the person has a saved name.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!joined || !roomCode) return undefined
    let timer = null
    let inFlight = false
    let stopped = false
    const interval = ['connect4', 'color-clash', 'ludo'].includes(activeApp) ? 1800 : 12000
    const schedule = (delay = interval) => {
      if (!stopped && !document.hidden) timer = window.setTimeout(run, delay)
    }
    const run = async () => {
      if (stopped || document.hidden || inFlight) return
      inFlight = true
      try {
        await roomRequest({ action: 'sync', name, color: avatarColor(clientId) }, { silent: true })
      } catch (error) {
        setRoomError(error instanceof Error ? error.message : 'Room connection interrupted.')
      } finally {
        inFlight = false
        schedule()
      }
    }
    const visibilityChange = () => {
      if (document.hidden) {
        window.clearTimeout(timer)
        timer = null
      } else {
        window.clearTimeout(timer)
        void run()
      }
    }
    const leaveOnPageHide = () => {
      const beacon = new Blob([JSON.stringify({ action: 'leave', roomCode, clientId })], { type: 'application/json' })
      navigator.sendBeacon(ROOM_STATE_URL, beacon)
    }
    schedule()
    document.addEventListener('visibilitychange', visibilityChange)
    window.addEventListener('pagehide', leaveOnPageHide)
    return () => {
      stopped = true
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', visibilityChange)
      window.removeEventListener('pagehide', leaveOnPageHide)
    }
  }, [activeApp, clientId, joined, name, roomCode, roomRequest])

  const setApp = useCallback(async (app, browserConfig) => {
    setActivityBusy(true)
    try {
      await roomRequest({ action: 'setApp', app, ...(browserConfig ? { browserConfig } : {}) })
      window.scrollTo({ top: 0, behavior: 'auto' })
    } catch (error) {
      setRoomError(error instanceof Error ? error.message : 'Could not change activity.')
    } finally {
      setActivityBusy(false)
    }
  }, [roomRequest])

  const gameAction = useCallback(async (gameActionPayload) => {
    if (actionBusy) return
    setActionBusy(true)
    try {
      await roomRequest({ action: 'gameAction', gameType: activeApp, gameVersion: gameState?.version, gameAction: gameActionPayload })
    } catch (error) {
      setRoomError(error instanceof Error ? error.message : 'Move could not be applied.')
    } finally {
      setActionBusy(false)
    }
  }, [actionBusy, activeApp, gameState?.version, roomRequest])

  const openCreateModal = () => {
    setEntryError('')
    setRoomModalMode(inviteCode ? 'invite' : 'create')
    setInviteModalOpen(true)
  }

  const openJoinModal = () => {
    setEntryError('')
    setRoomModalMode(inviteCode ? 'invite' : 'join')
    setInviteModalOpen(true)
  }

  const launchBrowser = (config) => setApp('browser', config)
  const launchGame = (app) => setApp(app)
  const backToHub = async () => {
    if (activeApp === 'browser') {
      setConfirmClose(true)
      return
    }
    await setApp('hub')
  }

  const goHome = async () => {
    if (joined && activeApp === 'browser') {
      setConfirmClose(true)
      return
    }
    setSelectedCategory('all')
    setSearchQuery('')
    if (joined && activeApp !== 'hub') await setApp('hub')
    else window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const goWatch = async () => {
    if (!joined) {
      setSelectedCategory('watch')
      setSearchQuery('')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    if (activeApp === 'browser') return
    await launchBrowser({ region, ublock })
  }

  const goGames = async () => {
    if (joined && activeApp === 'browser') {
      setConfirmClose(true)
      return
    }
    setSelectedCategory('multiplayer')
    setSearchQuery('')
    if (joined && activeApp !== 'hub') await setApp('hub')
    else window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const selectCategoryFromFooter = async (categoryId) => {
    if (joined && activeApp === 'browser') {
      setConfirmClose(true)
      return
    }
    setSelectedCategory(categoryId)
    setSearchQuery('')
    if (joined && activeApp !== 'hub') await setApp('hub')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const closeBrowser = async () => {
    setClosingBrowser(true)
    try {
      const sessionId = session?.session_id || roomState?.browserConfig?.session_id
      if (sessionId) {
        const response = await fetch(SESSION_URL, {
          method: 'DELETE',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ session_id: sessionId }),
        })
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(data.error || `Could not close browser (HTTP ${response.status}).`)
      }
      setSession(null)
      setSessionTimedOut(false)
      setConfirmClose(false)
      await setApp('hub')
    } catch (error) {
      setRoomError(error instanceof Error ? error.message : 'Could not close the shared browser.')
    } finally {
      setClosingBrowser(false)
    }
  }

  useEffect(() => {
    if (!joined || activeApp !== 'browser' || session || launchRef.current || !roomCode) return undefined
    let cancelled = false
    launchRef.current = true
    setRoomError('')
    const open = async () => {
      try {
        let response
        let data
        for (let attempt = 0; attempt < 2; attempt += 1) {
          response = await fetch(SESSION_URL, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              roomCode,
              region: roomState?.browserConfig?.region || 'AS',
              ublock: roomState?.browserConfig?.ublock ?? true,
            }),
          })
          data = await response.json().catch(() => ({}))
          if (response.ok) break
          if (attempt === 0 && [502, 504].includes(response.status)) {
            setRoomError('Waking the shared browser…')
            await wait(2000)
            continue
          }
          throw new Error(data.error || `Browser launch failed (HTTP ${response.status}).`)
        }
        if (!response?.ok || !data?.embed_url || !data?.session_id) {
          throw new Error(data?.error || 'The room service returned an incomplete browser session.')
        }
        if (cancelled) return
        setSession(data)
        await roomRequest(
          {
            action: 'setApp',
            app: 'browser',
            browserConfig: {
              region: roomState?.browserConfig?.region || 'AS',
              ublock: roomState?.browserConfig?.ublock ?? true,
              session_id: data.session_id,
            },
          },
          { silent: true },
        )
        setRoomError('')
      } catch (error) {
        if (!cancelled) setRoomError(error instanceof Error ? error.message : 'Could not start the shared browser.')
      } finally {
        if (!cancelled) launchRef.current = false
      }
    }
    void open()
    return () => {
      cancelled = true
      launchRef.current = false
    }
  }, [activeApp, joined, roomCode, roomRequest, roomState?.browserConfig?.region, roomState?.browserConfig?.ublock, session])

  useEffect(() => {
    if (activeApp !== 'browser') {
      setSession(null)
      setSessionTimedOut(false)
      setClosingWarning(false)
    }
  }, [activeApp])

  // Mount Hyperbeam only when the session changes; volume and smooth mode update live below.
  useEffect(() => {
    if (!joined || activeApp !== 'browser' || !session?.embed_url || !browserMountRef.current || sessionTimedOut) return undefined
    let cancelled = false
    let instance
    setRoomError('')
    setClosingWarning(false)
    Hyperbeam(browserMountRef.current, session.embed_url, {
      ...(session.admin_token ? { adminToken: session.admin_token } : {}),
      delegateKeyboard: true,
      volume: volumeRef.current / 100,
      timeout: 15000,
      playoutDelay: smoothRef.current,
      onDisconnect: (event) => {
        if (cancelled || leavingRef.current) return
        if (event?.type === 'request') {
          setConfirmClose(true)
          return
        }
        if (event?.type === 'inactive' || event?.type === 'absolute') {
          setSessionTimedOut(true)
          setRoomError('The shared browser timed out. Return to the hub to close it or relaunch.')
          return
        }
        setRoomError('The shared browser disconnected.')
      },
      onCloseWarning: (event) => {
        if (!cancelled) setClosingWarning(Boolean(event?.deadline))
      },
      onConnectionStateChange: (event) => {
        if (cancelled) return
        if (event?.state === 'playing') {
          reconnectFallbackRef.current = false
          setRoomError('')
        }
        if (event?.state === 'failed') {
          if (reconnectFallbackRef.current) {
            reconnectFallbackRef.current = false
            setRoomError('Connection failed. Reopening the shared browser…')
            setSession(null)
          } else {
            setRoomError('The shared browser connection failed.')
          }
        }
      },
    })
      .then((browser) => {
        if (cancelled) {
          browser.destroy()
          return
        }
        instance = browser
        browserRef.current = browser
        browser.volume = volumeRef.current / 100
        browser.playoutDelay = smoothRef.current
      })
      .catch((error) => {
        if (!cancelled) setRoomError(error instanceof Error ? error.message : 'Virtual browser failed to connect.')
      })
    return () => {
      cancelled = true
      try {
        instance?.destroy()
      } catch {
        /* Browser already closed. */
      }
      if (browserRef.current === instance) browserRef.current = null
    }
  }, [activeApp, joined, session, sessionTimedOut])

  useEffect(() => {
    if (browserRef.current) browserRef.current.volume = editingVolume / 100
  }, [editingVolume])

  useEffect(() => {
    if (browserRef.current) browserRef.current.playoutDelay = smooth
  }, [smooth])

  useEffect(() => {
    if (activeApp !== 'browser' || !session || sessionTimedOut) return undefined
    const timer = window.setInterval(() => {
      if (!document.hidden) browserRef.current?.ping()
    }, 10 * 60 * 1000)
    return () => window.clearInterval(timer)
  }, [activeApp, session, sessionTimedOut])

  const leaveRoom = useCallback(async () => {
    leavingRef.current = true
    try {
      await fetch(ROOM_STATE_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'leave', roomCode, clientId }),
      })
    } catch {
      /* Local exit remains available if room state is temporarily unreachable. */
    }
    try {
      browserRef.current?.destroy()
    } catch {
      /* Browser already closed. */
    }
    browserRef.current = null
    setSession(null)
    setRoomState(null)
    setJoined(false)
    setSelectedCategory('all')
    setSearchQuery('')
    setConfirmLeave(false)
    setConfirmClose(false)
    setRoomCode('')
    setInviteCode('')
    setEntryCode('')
    setRoomError('')
    setSessionTimedOut(false)
    window.history.replaceState({}, '', window.location.pathname)
    leavingRef.current = false
  }, [clientId, roomCode])

  const reconnectBrowser = () => {
    setRoomError('Reconnecting shared browser…')
    if (!browserRef.current) {
      setSession(null)
      return
    }
    reconnectFallbackRef.current = true
    try {
      browserRef.current.reconnect()
    } catch {
      reconnectFallbackRef.current = false
      setSession(null)
    }
  }

  const navigateBrowser = async (destination = url) => {
    const target = /^https?:\/\//i.test(destination) ? destination : `https://${destination}`
    try {
      await browserRef.current?.tabs?.update({ url: target })
      setUrl(target)
      setRoomError('')
    } catch {
      setRoomError('Could not open that address. Check the URL and try again.')
    }
  }

  const updateName = async (nextName) => {
    setName(nextName)
    window.localStorage.setItem('cinema_user_name', nextName)
    try {
      await roomRequest({ action: 'sync', name: nextName, color: avatarColor(clientId) })
    } catch {
      setRoomError('Name updated here, but room presence did not sync yet.')
    }
  }

  const hubSetRoomSettings = (key, value) => {
    if (key === 'region') setRegion(value)
    else setUblock(value)
  }

  const restartGame = () => {
    void gameAction({ type: 'restart' })
  }

  const browserControls = {
    url,
    setUrl,
    volume: editingVolume,
    setVolume: setEditingVolume,
    smooth,
    setSmooth,
    reconnect: reconnectBrowser,
    navigate: (value) => navigateBrowser(value || url),
    fullscreen: () => stageRef.current?.requestFullscreen?.(),
    quickLinks: QUICK_LINKS,
  }

  return (
    <div className={`site-shell ${activeApp === 'browser' ? 'is-browser-mode' : ''}`}>
      <a className="skip-link" href="#main">Skip to content</a>

      <Header
        joined={joined}
        roomCode={roomCode}
        participantCount={participants.length}
        activeApp={activeApp}
        selectedCategory={selectedCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        hasError={Boolean(roomError)}
        busy={activityBusy}
        onGoHome={goHome}
        onGoWatch={goWatch}
        onGoGames={goGames}
        onOpenCreate={openCreateModal}
        onLeave={() => setConfirmLeave(true)}
      />

      <main className="site-main" ref={stageRef} id="main" tabIndex={-1}>
        {joined && !roomState && (
          <div className="room-connect-loading" role="status">
            <LoaderCircle className="spin" size={22} />
            <strong>Connecting to room {roomCode}…</strong>
          </div>
        )}

        {activeApp === 'hub' && (!joined || roomState) && (
          <RoomLauncher
            joined={joined}
            roomCode={roomCode}
            clientId={clientId}
            name={name}
            setName={setName}
            inviteCode={inviteCode}
            entryCode={entryCode}
            setEntryCode={setEntryCode}
            entryError={entryError}
            setEntryError={setEntryError}
            entryBusy={entryBusy}
            onCreateRoom={() => enterRoom(createRoomCode())}
            onJoinRoom={(code) => enterRoom(code)}
            onOpenCreate={openCreateModal}
            onOpenJoin={openJoinModal}
            participants={participants}
            region={region}
            setRegion={(value) => hubSetRoomSettings('region', value)}
            ublock={ublock}
            setUblock={(value) => hubSetRoomSettings('ublock', value)}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onNameChange={updateName}
            onLaunchBrowser={launchBrowser}
            onLaunchGame={launchGame}
            onLeave={() => setConfirmLeave(true)}
            cleanCode={cleanCode}
            busy={activityBusy}
            roomPanelRef={roomPanelRef}
            nameInputRef={nameInputRef}
            codeInputRef={codeInputRef}
          />
        )}

        {joined && activeApp === 'browser' && (
          <div className="browser-shell">
            <h1 className="visually-hidden">Shared Browser</h1>
            <BrowserToolbar
              browser={browserControls}
              roomCode={roomCode}
              live={Boolean(session)}
              onClose={backToHub}
            />
            <div className="browser-viewport">
              <div className="browser-mount" ref={browserMountRef} />
              {!session && !roomError && (
                <div className="browser-loading" role="status">
                  <LoaderCircle className="spin" size={26} />
                  <span>Starting your shared cloud browser…</span>
                </div>
              )}
              {sessionTimedOut && (
                <div className="browser-overlay-card">
                  <h2>Browser session ended</h2>
                  <p>Return to the Activity Hub to close this session or launch a new one.</p>
                  <button className="btn-arcade-yellow" onClick={() => setConfirmClose(true)}>
                    Close &amp; Return to Hub
                  </button>
                </div>
              )}
              {closingWarning && !sessionTimedOut && (
                <div className="browser-warning" role="status">
                  <span>Browser closing soon due to inactivity.</span>
                  <button onClick={() => { browserRef.current?.ping(); setClosingWarning(false) }}>
                    Keep Watching
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {isGame && gameState && (
          <div className="game-shell">
            <RoomSidebar
              clientId={clientId}
              name={name}
              participants={participants}
              activeApp={activeApp}
              gameState={gameState}
              onNameChange={updateName}
              onBackHub={backToHub}
              onRestart={restartGame}
            />
            {activeApp === 'connect4' && (
              <ConnectFour gameState={gameState} clientId={clientId} onAction={gameAction} busy={actionBusy} />
            )}
            {activeApp === 'color-clash' && (
              <ColorClash gameState={gameState} clientId={clientId} onAction={gameAction} busy={actionBusy} />
            )}
            {activeApp === 'ludo' && (
              <Ludo gameState={gameState} clientId={clientId} onAction={gameAction} busy={actionBusy} />
            )}
          </div>
        )}
      </main>

      {activeApp !== 'browser' && (
        <Footer
          joined={joined}
          onSelectCategory={selectCategoryFromFooter}
          onGoWatch={goWatch}
          onGoHome={goHome}
          onOpenCreate={openCreateModal}
        />
      )}

      {roomError && (
        <div className="room-error-toast" role="status">
          <span>{roomError}</span>
          <button aria-label="Dismiss message" onClick={() => setRoomError('')}>×</button>
        </div>
      )}

      {/* CREATE / JOIN / INVITE ROOM DIALOG */}
      <Dialog
        open={!joined && inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        labelledBy="room-dialog-heading"
        className="app-dialog"
      >
        <section className="arcade-modal">
          <button type="button" className="modal-x" aria-label="Close dialog" onClick={() => setInviteModalOpen(false)}>
            ×
          </button>
          <span className="modal-ribbon">
            {roomModalMode === 'invite' ? 'ROOM INVITE' : roomModalMode === 'join' ? 'JOIN A ROOM' : 'CREATE A ROOM'}
          </span>
          <h2 id="room-dialog-heading">
            {roomModalMode === 'invite'
              ? `Join room ${inviteCode}`
              : roomModalMode === 'join'
                ? 'Enter a room code'
                : 'Start a private room'}
          </h2>
          <p>
            {roomModalMode === 'invite'
              ? 'Choose your display name to join your friend’s room right away.'
              : roomModalMode === 'join'
                ? 'Enter your name and the 6-character code shared by your friend.'
                : 'Pick a display name to generate a private 6-character room code.'}
          </p>

          {roomModalMode === 'invite' && (
            <div className="modal-code-box">
              <span>ROOM CODE</span>
              <strong translate="no">{inviteCode}</strong>
            </div>
          )}

          <label className="modal-field">
            <span>Your Name</span>
            <input
              autoFocus
              maxLength={40}
              placeholder="Enter your name…"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                setEntryError('')
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !entryBusy) {
                  if (roomModalMode === 'invite') enterRoom(inviteCode)
                  else if (roomModalMode === 'join') enterRoom(entryCode)
                  else enterRoom(createRoomCode())
                }
              }}
            />
          </label>

          {roomModalMode === 'join' && (
            <label className="modal-field">
              <span>6-Character Room Code</span>
              <input
                className="code-input"
                maxLength={6}
                spellCheck={false}
                autoComplete="off"
                placeholder="ABC123"
                value={entryCode}
                onChange={(event) => {
                  setEntryCode(cleanCode(event.target.value))
                  setEntryError('')
                }}
              />
            </label>
          )}

          {entryError && <p className="modal-error" role="alert">{entryError}</p>}

          <div className="modal-actions is-stacked">
            {roomModalMode === 'invite' && (
              <button type="button" className="btn-arcade-yellow" disabled={entryBusy} onClick={() => enterRoom(inviteCode)}>
                {entryBusy ? <LoaderCircle className="spin" size={14} /> : <ArrowRight size={14} />}
                <span>Join Room {inviteCode}</span>
              </button>
            )}
            {roomModalMode === 'create' && (
              <>
                <button type="button" className="btn-arcade-yellow" disabled={entryBusy} onClick={() => enterRoom(createRoomCode())}>
                  {entryBusy ? <LoaderCircle className="spin" size={14} /> : <Play size={14} fill="currentColor" />}
                  <span>Create Room</span>
                </button>
                <button type="button" className="btn-arcade-white" onClick={() => { setEntryError(''); setRoomModalMode('join') }}>
                  <Users size={14} />
                  <span>Join Existing Code Instead</span>
                </button>
              </>
            )}
            {roomModalMode === 'join' && (
              <>
                <button type="button" className="btn-arcade-yellow" disabled={entryBusy} onClick={() => enterRoom(entryCode)}>
                  {entryBusy ? <LoaderCircle className="spin" size={14} /> : <ArrowRight size={14} />}
                  <span>Join Room</span>
                </button>
                <button type="button" className="btn-arcade-white" onClick={() => { setEntryError(''); setRoomModalMode('create') }}>
                  <span>Create a New Room Instead</span>
                </button>
              </>
            )}
          </div>
        </section>
      </Dialog>

      <Dialog open={confirmClose} onClose={() => setConfirmClose(false)} labelledBy="close-browser-heading" className="app-dialog">
        <section className="arcade-modal">
          <button type="button" className="modal-x" aria-label="Close dialog" onClick={() => setConfirmClose(false)}>×</button>
          <span className="modal-ribbon" style={{ '--sys': 'var(--sys-watch)' }}>SHARED BROWSER</span>
          <h2 id="close-browser-heading">Close this browser?</h2>
          <p>This ends the shared Hyperbeam session for everyone, stops its usage, and returns the room to the Activity Hub.</p>
          <div className="modal-actions">
            <button type="button" className="btn-arcade-white" onClick={() => setConfirmClose(false)} disabled={closingBrowser}>
              Keep watching
            </button>
            <button type="button" className="btn-arcade-danger" onClick={closeBrowser} disabled={closingBrowser}>
              {closingBrowser ? <LoaderCircle className="spin" size={14} /> : null}
              Close browser
            </button>
          </div>
        </section>
      </Dialog>

      <Dialog open={confirmLeave} onClose={() => setConfirmLeave(false)} labelledBy="leave-room-heading" className="app-dialog">
        <section className="arcade-modal">
          <button type="button" className="modal-x" aria-label="Close dialog" onClick={() => setConfirmLeave(false)}>×</button>
          <span className="modal-ribbon" style={{ '--sys': 'var(--sys-strategy)' }}>ROOM {roomCode}</span>
          <h2 id="leave-room-heading">Leave this room?</h2>
          <p>You’ll return to the Gather homepage. The room and any active session stay available for everyone else inside.</p>
          <div className="modal-actions">
            <button type="button" className="btn-arcade-white" onClick={() => setConfirmLeave(false)}>
              Stay in room
            </button>
            <button type="button" className="btn-arcade-danger" onClick={leaveRoom}>
              Leave room
            </button>
          </div>
        </section>
      </Dialog>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<App />)
