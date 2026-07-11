'use client';
import { useState } from 'react';
import { studyTechniques, stories, getDailyQuote } from '../lib/content';

export default function StudentContent() {
  const [tab, setTab] = useState('techniques');
  const quote = getDailyQuote();

  return (
    <div>
      {/* Daily quote */}
      <div className="card" style={{ borderLeft: '3px solid var(--accent)' }}>
        <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--ink-faint)', fontWeight: 700, marginBottom: 8 }}>
          Today's thought
        </div>
        <p style={{ fontFamily: 'var(--serif)', fontSize: 19, lineHeight: 1.4, color: 'var(--ink)' }}>
          "{quote.text}"
        </p>
        <div style={{ marginTop: 10, fontSize: 13, color: 'var(--ink-soft)' }}>— {quote.author}</div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, margin: '18px 0' }}>
        <TabBtn active={tab === 'techniques'} onClick={() => setTab('techniques')}>Study Techniques</TabBtn>
        <TabBtn active={tab === 'stories'} onClick={() => setTab('stories')}>Stories</TabBtn>
      </div>

      {tab === 'techniques' && studyTechniques.map((t) => (
        <div key={t.id} className="card">
          <div className="title" style={{ fontFamily: 'var(--serif)', fontSize: 18, fontWeight: 600 }}>{t.name}</div>
          <div style={{ color: 'var(--accent-deep)', fontSize: 13.5, fontWeight: 600, margin: '4px 0 10px' }}>{t.oneLiner}</div>
          <p style={{ color: 'var(--ink-soft)', fontSize: 14.5, lineHeight: 1.6 }}>{t.body}</p>
          <div style={{ marginTop: 12, padding: '10px 13px', background: 'var(--accent-soft)', borderRadius: 8, fontSize: 13.5, color: 'var(--accent-deep)' }}>
            <strong>Try it:</strong> {t.try}
          </div>
        </div>
      ))}

      {tab === 'stories' && stories.map((s) => (
        <div key={s.id} className="card">
          <div className="title" style={{ fontFamily: 'var(--serif)', fontSize: 18, fontWeight: 600 }}>{s.title}</div>
          <div style={{ color: 'var(--ink-faint)', fontSize: 12.5, fontWeight: 600, margin: '4px 0 10px', textTransform: 'uppercase', letterSpacing: '.04em' }}>{s.source}</div>
          <p style={{ color: 'var(--ink-soft)', fontSize: 14.5, lineHeight: 1.6 }}>{s.body}</p>
          <div style={{ marginTop: 12, fontStyle: 'italic', fontFamily: 'var(--serif)', fontSize: 15, color: 'var(--ink)' }}>
            {s.lesson}
          </div>
        </div>
      ))}
    </div>
  );
}

function TabBtn({ active, onClick, children }) {
  return (
    <button onClick={onClick} className={active ? '' : 'btn-quiet'} style={{ flex: 1, padding: '9px 12px', fontSize: 13.5 }}>
      {children}
    </button>
  );
}
