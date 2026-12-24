import React from 'react'
import { ArrowLeft, ExternalLink, Globe, Maximize2, RefreshCw, Volume2, VolumeX } from 'lucide-react'

export default function BrowserToolbar({ browser, roomCode, live, onClose }) {
  const muted = browser.volume === 0

  return (
    <div className="browser-toolbar" role="toolbar" aria-label="Shared browser controls">
      <div className="browser-toolbar-main">
        <span className={`browser-live-chip ${live ? 'is-live' : ''}`} role="status">
          <i aria-hidden="true" />
          <span>{live ? 'LIVE' : 'BOOTING'}</span>
          <strong translate="no">{roomCode}</strong>
        </span>

        <form
          className="browser-url-form"
          onSubmit={(event) => {
            event.preventDefault()
            browser.navigate()
          }}
        >
          <Globe size={14} className="browser-url-icon" aria-hidden="true" />
          <input
            type="text"
            inputMode="url"
            aria-label="Website URL"
            placeholder="Enter URL (e.g. youtube.com)"
            value={browser.url}
            onChange={(event) => browser.setUrl(event.target.value)}
          />
          <button type="submit" className="browser-go-btn">Go</button>
        </form>

        <div className="browser-quick-links" aria-label="Quick launch sites">
          {browser.quickLinks.map((link) => (
            <button
              key={link.label}
              type="button"
              className="browser-quick-btn"
              onClick={() => browser.navigate(link.url)}
            >
              <span>{link.label}</span>
              <ExternalLink size={11} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>

      <div className="browser-toolbar-controls">
        <label className="browser-volume-control">
          {muted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
          <input
            type="range"
            min="0"
            max="100"
            value={browser.volume}
            aria-label="Browser volume"
            onChange={(event) => browser.setVolume(Number(event.target.value))}
          />
          <small>{browser.volume}%</small>
        </label>

        <button
          type="button"
          className={`browser-tool-btn ${browser.smooth ? 'is-active' : ''}`}
          aria-pressed={browser.smooth}
          onClick={() => browser.setSmooth(!browser.smooth)}
        >
          <span>Smooth</span>
          <strong>{browser.smooth ? 'ON' : 'OFF'}</strong>
        </button>

        <button type="button" className="browser-tool-btn" onClick={browser.reconnect} title="Reconnect stream">
          <RefreshCw size={13} aria-hidden="true" />
          <span className="tool-btn-label">Reconnect</span>
        </button>

        <button type="button" className="browser-tool-btn" onClick={browser.fullscreen} title="Fullscreen">
          <Maximize2 size={13} aria-hidden="true" />
          <span className="tool-btn-label">Fullscreen</span>
        </button>

        <button type="button" className="browser-close-btn" onClick={onClose}>
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Close</span>
        </button>
      </div>
    </div>
  )
}
