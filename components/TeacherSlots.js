'use client';
import { useEffect, useState, useCallback } from 'react';
import { createClient } from '../lib/supabaseClient';
import { upcomingDays, slotsForDay, rangeToSlots, fmtTime, fmtDay, WINDOWS } from '../lib/slots';

export default function TeacherSlots({ teacherId }) {
  const supabase = createClient();
  const [open, setOpen] = useState({}); // key: ISO start -> slot row
  const [busy, setBusy] = useState(false);
  const days = upcomingDays(14);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('slots').select('*').eq('teacher_id', teacherId)
      .gte('starts_at', new Date().toISOString())
      .order('starts_at', { ascending: true });
    const map = {};
    (data || []).forEach((s) => { map[new Date(s.starts_at).toISOString()] = s; });
    setOpen(map);
  }, [supabase, teacherId]);

  useEffect(() => { load(); }, [load]);

  async function openSlots(dates) {
    setBusy(true);
    const rows = dates
      .filter((d) => !open[d.toISOString()])
      .map((d) => ({ teacher_id: teacherId, starts_at: d.toISOString() }));
    if (rows.length) await supabase.from('slots').insert(rows);
    await load(); setBusy(false);
  }

  async function removeSlot(slot) {
    if (slot.student_id) {
      if (!confirm(`This slot is booked by ${slot.student_name}. Remove anyway?`)) return;
    }
    setBusy(true);
    await supabase.from('slots').delete().eq('id', slot.id);
    await load(); setBusy(false);
  }

  async function toggleDay(day) {
    const all = day.slots;
    const allOpen = all.every((d) => open[d.toISOString()]);
    if (allOpen) {
      // close only the FREE ones
      setBusy(true);
      const freeIds = all.map((d) => open[d.toISOString()]).filter((s) => s && !s.student_id).map((s) => s.id);
      if (freeIds.length) await supabase.from('slots').delete().in('id', freeIds);
      await load(); setBusy(false);
    } else {
      await openSlots(all);
    }
  }

  return (
    <div>
      <p style={{ color: 'var(--ink-soft)', fontSize: 14, marginBottom: 16 }}>
        Open the 15-minute slots you're available for. Students can book only what you open.
      </p>

      {days.length === 0 && <div className="empty">No available days in the next two weeks.</div>}

      {days.map((day) => {
        const total = day.slots.length;
        const openCount = day.slots.filter((d) => open[d.toISOString()]).length;
        return (
          <div key={day.date.toISOString()} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <strong style={{ fontFamily: 'var(--serif)', fontSize: 17 }}>{fmtDay(day.date)}</strong>
              <button className="btn-quiet btn-small" onClick={() => toggleDay(day)} disabled={busy}>
                {openCount === total ? 'Close free slots' : 'Open all'}
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {day.slots.map((d) => {
                const iso = d.toISOString();
                const slot = open[iso];
                const booked = slot && slot.student_id;
                return (
                  <button
                    key={iso}
                    onClick={() => slot ? removeSlot(slot) : openSlots([d])}
                    disabled={busy}
                    title={booked ? `Booked by ${slot.student_name}` : (slot ? 'Open — tap to close' : 'Tap to open')}
                    style={{
                      padding: '7px 11px', fontSize: 13, borderRadius: 8,
                      border: '1px solid ' + (slot ? 'var(--accent)' : 'var(--rule)'),
                      background: booked ? 'var(--amber-soft)' : (slot ? 'var(--accent)' : 'var(--paper-2)'),
                      color: booked ? '#86560c' : (slot ? '#fff' : 'var(--ink-soft)'),
                      cursor: 'pointer', width: 'auto',
                    }}
                  >
                    {fmtTime(d)}{booked ? ' 🔒' : ''}
                  </button>
                );
              })}
            </div>
            {day.slots.some((d) => open[d.toISOString()]?.student_id) && (
              <div style={{ marginTop: 12, fontSize: 13, color: 'var(--ink-soft)' }}>
                {day.slots.map((d) => open[d.toISOString()]).filter((s) => s?.student_id).map((s) => (
                  <div key={s.id} style={{ padding: '6px 0', borderTop: '1px solid var(--rule-soft)' }}>
                    <strong>{fmtTime(new Date(s.starts_at))}</strong> — {s.student_name}
                    {s.note && <span style={{ color: 'var(--ink-faint)' }}> · "{s.note}"</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
