'use client';
import { useEffect, useState, useCallback } from 'react';
import { createClient } from '../lib/supabaseClient';
import { fmtTime, fmtDay, canCancel, CANCEL_CUTOFF_HOURS } from '../lib/slots';

export default function StudentBooking({ profile }) {
  const supabase = createClient();
  const [slots, setSlots] = useState([]);
  const [busy, setBusy] = useState(false);
  const [noteFor, setNoteFor] = useState(null); // slot id being booked
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('slots').select('*').eq('teacher_id', profile.teacher_id)
      .gte('starts_at', new Date().toISOString())
      .order('starts_at', { ascending: true });
    setSlots(data || []);
  }, [supabase, profile.teacher_id]);

  useEffect(() => { load(); }, [load]);

  async function book(slot) {
    setErr(''); setBusy(true);
    const { error } = await supabase.from('slots')
      .update({ student_id: profile.id, student_name: profile.full_name, note: note.trim(), booked_at: new Date().toISOString() })
      .eq('id', slot.id).is('student_id', null); // only if still free
    setBusy(false); setNoteFor(null); setNote('');
    if (error) { setErr('That slot was just taken. Pick another.'); }
    await load();
  }

  async function cancel(slot) {
    setBusy(true);
    await supabase.from('slots')
      .update({ student_id: null, student_name: null, note: null, booked_at: null })
      .eq('id', slot.id);
    setBusy(false); await load();
  }

  // group by day
  const byDay = {};
  slots.forEach((s) => {
    const key = fmtDay(new Date(s.starts_at));
    (byDay[key] = byDay[key] || []).push(s);
  });

  const myBookings = slots.filter((s) => s.student_id === profile.id);

  return (
    <div>
      <p style={{ color: 'var(--ink-soft)', fontSize: 14, marginBottom: 16 }}>
        Book a 15-minute session with your teacher. You can cancel up to {CANCEL_CUTOFF_HOURS} hours before.
      </p>

      {myBookings.length > 0 && (
        <div className="card" style={{ borderLeft: '3px solid var(--accent)' }}>
          <strong style={{ fontFamily: 'var(--serif)', fontSize: 16 }}>Your sessions</strong>
          {myBookings.map((s) => (
            <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, flexWrap: 'wrap', gap: 8 }}>
              <span>{fmtDay(new Date(s.starts_at))} · {fmtTime(new Date(s.starts_at))}{s.note ? ` · "${s.note}"` : ''}</span>
              {canCancel(s.starts_at)
                ? <button className="btn-quiet btn-small" onClick={() => cancel(s)} disabled={busy}>Cancel</button>
                : <span style={{ fontSize: 12, color: 'var(--ink-faint)' }}>Too late to cancel</span>}
            </div>
          ))}
        </div>
      )}

      {err && <div className="notice err">{err}</div>}

      {slots.length === 0 ? (
        <div className="empty"><div className="big">No open slots</div>Your teacher hasn't opened any sessions yet. Check back later.</div>
      ) : (
        Object.entries(byDay).map(([day, daySlots]) => (
          <div key={day} className="card">
            <strong style={{ fontFamily: 'var(--serif)', fontSize: 17 }}>{day}</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              {daySlots.map((s) => {
                const mine = s.student_id === profile.id;
                const taken = s.student_id && !mine;
                return (
                  <button
                    key={s.id}
                    onClick={() => !taken && !mine && setNoteFor(s.id)}
                    disabled={busy || taken || mine}
                    style={{
                      padding: '7px 11px', fontSize: 13, borderRadius: 8, width: 'auto',
                      border: '1px solid ' + (mine ? 'var(--accent)' : taken ? 'var(--rule)' : 'var(--accent)'),
                      background: mine ? 'var(--accent)' : taken ? 'var(--rule-soft)' : 'var(--paper-2)',
                      color: mine ? '#fff' : taken ? 'var(--ink-faint)' : 'var(--accent-deep)',
                      cursor: taken || mine ? 'default' : 'pointer',
                      opacity: taken ? 0.6 : 1,
                    }}
                  >
                    {fmtTime(new Date(s.starts_at))}{mine ? ' ✓' : taken ? ' · taken' : ''}
                  </button>
                );
              })}
            </div>

            {daySlots.some((s) => s.id === noteFor) && (
              <div style={{ marginTop: 14 }}>
                <div className="field">
                  <label>Add a note (what do you want to discuss?)</label>
                  <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Confused about a topic, need guidance on…" style={{ minHeight: 70 }} />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => book(daySlots.find((s) => s.id === noteFor))} disabled={busy} className="btn-small">
                    {busy ? 'Booking…' : `Book ${fmtTime(new Date(daySlots.find((s) => s.id === noteFor).starts_at))}`}
                  </button>
                  <button className="btn-quiet btn-small" onClick={() => { setNoteFor(null); setNote(''); }}>Cancel</button>
                </div>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
