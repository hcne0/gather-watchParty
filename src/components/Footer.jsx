import React from 'react'
import { Clapperboard } from 'lucide-react'
import { ACTIVITIES, CATEGORIES } from '../data/activities.js'

export default function Footer({ joined, onSelectCategory, onGoWatch, onGoHome, onOpenCreate }) {
  const counts = {}
  for (const cat of CATEGORIES) {
    counts[cat.id] = ACTIVITIES.filter((activity) => activity.categories.includes(cat.id)).length
  }

  return (
    <footer className="site-footer">
      <div className="footer-checker" aria-hidden="true" />
      <div className="footer-inner">
        <div className="footer-top">
          <div className="footer-brand-col">
            <div className="hdr-brand is-static">
              <span className="hdr-brand-mark" aria-hidden="true">
                <Clapperboard size={18} />
              </span>
              <span className="hdr-brand-text">
                <strong>GATHER</strong>
                <small>ROOM HUB</small>
              </span>
            </div>
            <p className="footer-tagline">
              Private rooms for friends to watch together and play multiplayer games in the browser.
            </p>
          </div>

          <div className="footer-cats-col">
            <span className="footer-label">PICK A CATEGORY</span>
            <div className="footer-tiles">
              {CATEGORIES.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className="footer-tile"
                  style={{ '--tile-sys': category.accent }}
                  onClick={() => onSelectCategory(category.id)}
                >
                  <span className="footer-tile-label">{category.shortLabel}</span>
                  <strong className="footer-tile-count">{counts[category.id]}</strong>
                </button>
              ))}
            </div>
          </div>
        </div>

        <nav className="footer-links" aria-label="Footer navigation">
          <button type="button" onClick={onGoHome}>
            {joined ? 'Activity Hub' : 'Home'}
          </button>
          <button type="button" onClick={onGoWatch}>
            Watch Party
          </button>
          <button type="button" onClick={() => onSelectCategory('multiplayer')}>
            Multiplayer Games
          </button>
          <button type="button" onClick={() => onSelectCategory('strategy')}>
            Strategy Games
          </button>
          <button type="button" onClick={() => onSelectCategory('casual')}>
            Casual Games
          </button>
          {!joined && (
            <button type="button" onClick={onOpenCreate}>
              Create a Room
            </button>
          )}
        </nav>

        <div className="footer-bottom">
          <p>No accounts, no installs. Only people with your 6-character room link can join.</p>
          <span className="footer-mark">GATHER</span>
        </div>
      </div>
    </footer>
  )
}
