import React, { useMemo } from 'react'
import { ArrowRight, Play, SearchX, Users } from 'lucide-react'
import { ACTIVITIES, CATEGORIES, COLLECTIONS, filterActivities } from './data/activities.js'
import ActivityCard from './components/ActivityCard.jsx'
import RoomBar from './components/RoomBar.jsx'

const DOOR_THUMBS = {
  all: ['/art/watch-party.jpg', '/art/connect-four.jpg'],
  multiplayer: ['/art/connect-four.jpg', '/art/color-clash.jpg'],
  watch: ['/art/watch-party.jpg'],
  strategy: ['/art/connect-four.jpg'],
  casual: ['/art/color-clash.jpg', '/art/ludo.jpg'],
}

export default function RoomLauncher({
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
  onOpenCreate,
  onOpenJoin,
  participants,
  region,
  setRegion,
  ublock,
  setUblock,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  onNameChange,
  onLaunchBrowser,
  onLaunchGame,
  onLeave,
  cleanCode,
  busy,
  roomPanelRef,
  nameInputRef,
  codeInputRef,
}) {
  const categoryCounts = useMemo(() => {
    const counts = {}
    for (const cat of CATEGORIES) {
      counts[cat.id] = ACTIVITIES.filter((activity) => activity.categories.includes(cat.id)).length
    }
    return counts
  }, [])

  const isFiltered = selectedCategory !== 'all' || Boolean(searchQuery.trim())
  const filteredActivities = useMemo(
    () => filterActivities({ category: selectedCategory, query: searchQuery }),
    [selectedCategory, searchQuery],
  )
  const activeCategory = CATEGORIES.find((cat) => cat.id === selectedCategory) || CATEGORIES[0]

  const handleActivityClick = (activity) => {
    if (!joined) {
      onOpenCreate()
      return
    }
    if (activity.kind === 'browser') onLaunchBrowser({ region, ublock })
    else onLaunchGame(activity.id)
  }

  return (
    <div className="home-page">
      {/* HERO SECTION (Matching WASM Arcade homepage cadence) */}
      <section className="hero-section">
        <div className="hero-top-row">
          <div className="hero-copy">
            <h1 className="hero-title">Play Together. Watch Together.</h1>
            <p className="hero-subtitle">
              A private space for friends to watch, play and spend time together.{' '}
              {joined
                ? `Room ${roomCode} · ${participants.length} ${participants.length === 1 ? 'person' : 'people'} inside.`
                : '4 live activities. No install, no account.'}
            </p>
          </div>

          {!joined && (
            <div className="hero-ctas">
              <button type="button" className="btn-arcade-yellow" onClick={onOpenCreate}>
                <Play size={14} fill="currentColor" aria-hidden="true" />
                <span>Create a Room</span>
              </button>
              <button type="button" className="btn-arcade-white" onClick={onOpenJoin}>
                <Users size={14} aria-hidden="true" />
                <span>Join a Room</span>
              </button>
            </div>
          )}
        </div>

        {/* COLORFUL CATEGORY DOOR CARDS (WASM Arcade's signature 5-card system strip) */}
        <div className="doors-grid" role="group" aria-label="Browse by category">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category.id && !searchQuery.trim()
            const thumbs = DOOR_THUMBS[category.id] || []
            return (
              <button
                key={category.id}
                type="button"
                className={`door-card ${active ? 'is-active' : ''}`}
                style={{ '--sys': category.accent }}
                aria-pressed={active}
                onClick={() => {
                  onSelectCategory(category.id)
                  onSearchChange('')
                }}
              >
                <span className="door-thumbs" aria-hidden="true">
                  {thumbs.map((src) => (
                    <img key={src} src={src} alt="" loading="eager" decoding="async" />
                  ))}
                </span>
                <span className="door-label">{category.label}</span>
                <span className="door-count">
                  <strong>{categoryCounts[category.id]}</strong>
                  <small>{categoryCounts[category.id] === 1 ? 'ITEM' : 'ITEMS'}</small>
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* FILTERED / SEARCH RESULTS VIEW */}
      {isFiltered ? (
        <section className="catalog-section" aria-live="polite">
          <div className="section-head">
            <span className="section-ribbon" style={{ '--sys': activeCategory.accent }}>
              {searchQuery.trim() ? `SEARCH: "${searchQuery.trim()}"` : activeCategory.label}
            </span>
            <button
              type="button"
              className="see-all-btn"
              onClick={() => {
                onSelectCategory('all')
                onSearchChange('')
              }}
            >
              Show All {ACTIVITIES.length} <ArrowRight size={13} aria-hidden="true" />
            </button>
          </div>

          {filteredActivities.length ? (
            <div className="split-grid">
              {filteredActivities.map((activity) => (
                <ActivityCard
                  key={activity.id}
                  activity={activity}
                  participantCount={participants.length}
                  joined={joined}
                  busy={busy}
                  onLaunch={handleActivityClick}
                  variant="split"
                />
              ))}
            </div>
          ) : (
            <div className="empty-state-box">
              <SearchX size={32} aria-hidden="true" />
              <h2>No matching activities</h2>
              <p>Gather has 4 live activities: Shared Browser, Connect Four, Color Clash, and Ludo.</p>
              <button
                type="button"
                className="btn-arcade-yellow"
                onClick={() => {
                  onSelectCategory('all')
                  onSearchChange('')
                }}
              >
                Reset Search &amp; Filters
              </button>
            </div>
          )}
        </section>
      ) : (
        <>
          {/* FEATURED: START HERE (4-column poster shelf like WASM Arcade) */}
          <section className="catalog-section" id="featured">
            <div className="section-head">
              <span className="section-ribbon is-rainbow">START HERE</span>
              <span className="section-note">4 live activities in Gather</span>
            </div>

            <div className="poster-grid">
              {ACTIVITIES.map((activity) => (
                <ActivityCard
                  key={activity.id}
                  activity={activity}
                  participantCount={participants.length}
                  joined={joined}
                  busy={busy}
                  onLaunch={handleActivityClick}
                  variant="poster"
                />
              ))}
            </div>
          </section>

          {/* MID-PAGE FEATURE BANNER (Create/Join Room OR Live Room Controls) */}
          <RoomBar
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
            onCreateRoom={onCreateRoom}
            onJoinRoom={onJoinRoom}
            participants={participants}
            region={region}
            setRegion={setRegion}
            ublock={ublock}
            setUblock={setUblock}
            onNameChange={onNameChange}
            onLeave={onLeave}
            cleanCode={cleanCode}
            roomPanelRef={roomPanelRef}
            nameInputRef={nameInputRef}
            codeInputRef={codeInputRef}
          />

          {/* COLLECTION PREVIEW SECTIONS */}
          {COLLECTIONS.map((collection) => {
            const items = collection.activityIds
              .map((id) => ACTIVITIES.find((a) => a.id === id))
              .filter(Boolean)
            return (
              <section key={collection.id} className="catalog-section">
                <div className="section-head">
                  <span className="section-ribbon" style={{ '--sys': collection.accent }}>
                    {collection.title}
                  </span>
                  <button
                    type="button"
                    className="see-all-btn"
                    onClick={() => {
                      if (collection.id === 'watch' && joined) {
                        onLaunchBrowser({ region, ublock })
                      } else {
                        onSelectCategory(collection.categoryId)
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }
                    }}
                  >
                    {collection.id === 'watch' && joined ? 'Open Browser' : `See All ${items.length}`}{' '}
                    <ArrowRight size={13} aria-hidden="true" />
                  </button>
                </div>

                <div className={`split-grid ${items.length === 1 ? 'is-single' : ''}`}>
                  {items.map((activity) => (
                    <ActivityCard
                      key={activity.id}
                      activity={activity}
                      participantCount={participants.length}
                      joined={joined}
                      busy={busy}
                      onLaunch={handleActivityClick}
                      variant="split"
                    />
                  ))}
                </div>
              </section>
            )
          })}
        </>
      )}

      {/* When filtered and unjoined, still keep the Room Access strip handy */}
      {isFiltered && (
        <RoomBar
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
          onCreateRoom={onCreateRoom}
          onJoinRoom={onJoinRoom}
          participants={participants}
          region={region}
          setRegion={setRegion}
          ublock={ublock}
          setUblock={setUblock}
          onNameChange={onNameChange}
          onLeave={onLeave}
          cleanCode={cleanCode}
          roomPanelRef={roomPanelRef}
          nameInputRef={nameInputRef}
          codeInputRef={codeInputRef}
        />
      )}
    </div>
  )
}
