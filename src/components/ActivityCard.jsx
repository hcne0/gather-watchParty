import React from 'react'
import { Gamepad2, MonitorPlay, Play, Users } from 'lucide-react'
import { getActivityStatus } from '../data/activities.js'

export default function ActivityCard({ activity, participantCount, joined, busy, onLaunch, variant = 'poster' }) {
  const status = getActivityStatus(activity, participantCount, joined)
  const disabled = Boolean(busy || (joined && !status.ready))
  const Icon = activity.kind === 'browser' ? MonitorPlay : Gamepad2

  if (variant === 'split') {
    return (
      <article
        className={`arc-card arc-card-split ${disabled ? 'is-disabled' : ''}`}
        style={{ '--sys': activity.accent }}
      >
        <button
          type="button"
          className="arc-card-btn"
          disabled={disabled}
          onClick={() => onLaunch(activity)}
          aria-label={`${joined ? activity.actionLabel : 'Start room for'}: ${activity.title} (${activity.playersLabel})`}
        >
          <div className="arc-card-media">
            <img src={activity.image} alt={activity.imageAlt} loading="eager" decoding="async" />
            <span className={`arc-badge tone-${status.tone}`}>{status.label}</span>
          </div>
          <div className="arc-card-body">
            <span className="arc-card-kicker">
              {activity.typeLabel} · {activity.platformTag}
            </span>
            <h3 className="arc-card-title">{activity.title}</h3>
            <p className="arc-card-desc">{activity.description}</p>
            <div className="arc-card-foot">
              <span className="arc-play-pill" aria-hidden="true">
                <Play size={12} fill="currentColor" />
                {joined ? activity.actionLabel : 'Enter Room'}
              </span>
              <span className="arc-meta-players">
                <Users size={12} aria-hidden="true" />
                {activity.playersLabel}
              </span>
            </div>
          </div>
        </button>
      </article>
    )
  }

  return (
    <article
      className={`arc-card arc-card-poster ${disabled ? 'is-disabled' : ''}`}
      style={{ '--sys': activity.accent }}
    >
      <button
        type="button"
        className="arc-card-btn"
        disabled={disabled}
        onClick={() => onLaunch(activity)}
        aria-label={`${joined ? activity.actionLabel : 'Start room for'}: ${activity.title} (${activity.playersLabel})`}
      >
        <div className="arc-card-media">
          <img src={activity.image} alt={activity.imageAlt} loading="eager" decoding="async" />
          <span className={`arc-badge tone-${status.tone}`}>{status.label}</span>
        </div>
        <div className="arc-card-body">
          <h3 className="arc-card-title">{activity.title}</h3>
          <p className="arc-card-desc">{activity.description}</p>
          <div className="arc-card-meta">
            <span className="arc-meta-type">
              <Icon size={13} aria-hidden="true" />
              {activity.typeLabel}
            </span>
            <span className="arc-meta-players">{activity.playersLabel}</span>
          </div>
          <span className="arc-play-bar" aria-hidden="true">
            <Play size={12} fill="currentColor" />
            {joined ? activity.actionLabel : 'Create / Join'}
          </span>
        </div>
      </button>
    </article>
  )
}
