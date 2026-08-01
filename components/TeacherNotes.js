'use client';
import { useEffect, useState, useCallback } from 'react';
import { createClient } from '../lib/supabaseClient';

export default function TeacherNotes({ teacherId }) {
  const supabase = createClient();
  const [appStudents, setAppStudents] = useState([]);
  const [manualStudents, setManualStudents] = useState([]);
  const [selected, setSelected] = useState(''); // "app:<id>" or "manual:<id>"
  const [notes, setNotes] = useState([]);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(null);

  // add-student form
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newBatch, setNewBatch] = useState('');

  const loadStudents = useCallback(async () => {
    const [{ data: app }, { data: manual }] = await Promise.all([
      supabase.from('profiles').select('id, full_name, batch').eq('teacher_id', teacherId).order('full_name'),
      supabase.from('manual_students').select('id, full_name, batch').eq('teacher_id', teacherId).order('full_name'),
    ]);
    setAppStudents(app || []);
    setManualStudents(manual || []);
  }, [supabase, teacherId]);

  useEffect(() => { loadStudents(); }, [loadStudents]);

  // Parse the selected value.
  const [kind, sid] = selected ? selected.split(':') : ['', ''];
  const student =
    kind === 'app' ? appStudents.find((s) => s.id === sid)
    : kind === 'manual' ? manualStudents.find((s) => s.id === sid)
    : null;

  const loadNotes = useCallback(async () => {
    if (!sid) { setNotes([]); return; }
    const { data } = await supabase
      .from('notes').select('*')
      .eq('teacher_id', teacherId).eq('student_id', sid)
      .order('created_at', { ascending: false });
    setNotes(data || []);
  }, [supabase, teacherId, sid]);

  useEffect(() => { loadNotes(); setReport(null); }, [loadNotes]);

  async function addStudent() {
    if (!newName.trim() || !newBatch.trim()) return;
    setBusy(true);
    const { data } = await supabase.from('manual_students')
      .insert({ teacher_id: teacherId, full_name: newName.trim(), batch: newBatch.trim() })
      .select().single();
    setNewName(''); setNewBatch(''); setShowAdd(false); setBusy(false);
    await loadStudents();
    if (data) setSelected(`manual:${data.id}`);
  }

  async function addNote() {
    if (!sid || !body.trim()) return;
    setBusy(true);
    await supabase.from('notes').insert({
      teacher_id: teacherId,
      student_id: sid,
      student_kind: kind,
      student_name: student?.full_name || '',
      body: body.trim(),
    });
    setBody(''); setBusy(false); loadNotes();
  }

  async function deleteNote(id) {
    if (!confirm('Delete this note?')) return;
    await supabase.from('notes').delete().eq('id', id);
    loadNotes();
  }

  async function buildReport() {
    setBusy(true);
    let threads = [];
    // Only app students can have issues.
    if (kind === 'app') {
      const { data: issues } = await supabase
        .from('issues').select('id, title, status, created_at')
        .eq('student_id', sid).order('created_at', { ascending: true });
      if (issues && issues.length) {
        const ids = issues.map((i) => i.id);
        const { data: msgs } = await supabase
          .from('messages').select('issue_id, sender_role, body, created_at')
          .in('issue_id', ids).order('created_at', { ascending: true });
        threads = issues.map((i) => ({ ...i, messages: (msgs || []).filter((m) => m.issue_id === i.id) }));
      }
    }
    setReport({ student, kind, notes, threads });
    setBusy(false);
  }

  function downloadReport() {
    if (!report) return;
    const L = [];
    L.push(`STUDENT REPORT — ${report.student?.full_name || ''}`);
    L.push(`Batch: ${report.student?.batch || ''}`);
    if (report.kind === 'manual') L.push('(added manually — notes only)');
    L.push(`Generated: ${new Date().toLocaleString()}`);
    L.push('='.repeat(48)); L.push('');
    L.push('SESSION NOTES'); L.push('-'.repeat(20));
    if (report.notes.length === 0) L.push('(no notes yet)');
    report.notes.slice().reverse().forEach((n) => {
      L.push(`[${new Date(n.created_at).toLocaleString()}]`); L.push(n.body); L.push('');
    });
    if (report.kind === 'app') {
      L.push(''); L.push('ISSUES & CONVERSATIONS'); L.push('-'.repeat(20));
      if (report.threads.length === 0) L.push('(no issues raised)');
      report.threads.forEach((t) => {
        L.push(`• ${t.title}  [${t.status}]  (${new Date(t.created_at).toLocaleDateString()})`);
        t.messages.forEach((m) => L.push(`    ${m.sender_role === 'teacher' ? 'You' : 'Student'}: ${m.body}`));
        L.push('');
      });
    }
    const blob = new Blob([L.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `report-${(report.student?.full_name || 'student').replace(/\s+/g, '-')}.txt`;
    a.click(); URL.revokeObjectURL(url);
  }

  return (
    <div>
      <p style={{ color: 'var(--ink-soft)', fontSize: 14, marginBottom: 16 }}>
        Keep private notes after each session. Generate a full report of any student anytime.
      </p>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 10, marginBottom: selected || showAdd ? 16 : 0, flexWrap: 'wrap' }}>
          <div className="field" style={{ marginBottom: 0, flex: 1, minWidth: 180 }}>
            <label>Student</label>
            <select value={selected} onChange={(e) => setSelected(e.target.value)}>
              <option value="">Select a student…</option>
              {appStudents.length > 0 && (
                <optgroup label="On the app">
                  {appStudents.map((s) => <option key={s.id} value={`app:${s.id}`}>{s.full_name} · {s.batch}</option>)}
                </optgroup>
              )}
              {manualStudents.length > 0 && (
                <optgroup label="Added by me">
                  {manualStudents.map((s) => <option key={s.id} value={`manual:${s.id}`}>{s.full_name} · {s.batch}</option>)}
                </optgroup>
              )}
            </select>
          </div>
          <button className="btn-quiet btn-small" onClick={() => setShowAdd((v) => !v)} style={{ whiteSpace: 'nowrap' }}>
            {showAdd ? 'Cancel' : '+ Add student'}
          </button>
        </div>

        {showAdd && (
          <div style={{ padding: '14px', background: 'var(--paper-2)', borderRadius: 9, marginBottom: 16 }}>
            <div className="field">
              <label>Name</label>
              <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Student's name" />
            </div>
            <div className="field" style={{ marginBottom: 12 }}>
              <label>Batch</label>
              <input type="text" value={newBatch} onChange={(e) => setNewBatch(e.target.value)} placeholder="e.g. JEE 2027 - Alpha" />
            </div>
            <button onClick={addStudent} disabled={busy || !newName.trim() || !newBatch.trim()} className="btn-small">
              {busy ? 'Adding…' : 'Add student'}
            </button>
            <div style={{ fontSize: 12, color: 'var(--ink-faint)', marginTop: 8 }}>
              For notes only — this student won't have a login.
            </div>
          </div>
        )}

        {selected && (
          <>
            <div className="field">
              <label>New note</label>
              <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="What did you cover? What should you follow up on?" />
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }} className="btn-row">
              <button onClick={addNote} disabled={busy || !body.trim()}>{busy ? 'Saving…' : 'Save note'}</button>
              <button className="btn-quiet" onClick={buildReport} disabled={busy}>Generate report</button>
            </div>
          </>
        )}
      </div>

      {report && (
        <div className="card" style={{ borderLeft: '3px solid var(--accent)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
            <strong style={{ fontFamily: 'var(--serif)', fontSize: 17 }}>Report · {report.student?.full_name}</strong>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn-quiet btn-small" onClick={downloadReport}>Download</button>
              <button className="btn-quiet btn-small" onClick={() => setReport(null)}>Close</button>
            </div>
          </div>
          <div style={{ fontSize: 13.5, color: 'var(--ink-soft)' }}>
            <strong style={{ color: 'var(--ink)' }}>Notes ({report.notes.length})</strong>
            {report.notes.length === 0 && <div style={{ color: 'var(--ink-faint)', marginTop: 4 }}>No notes yet.</div>}
            {report.notes.slice().reverse().map((n) => (
              <div key={n.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--rule-soft)' }}>
                <div style={{ fontSize: 11.5, color: 'var(--ink-faint)' }}>{new Date(n.created_at).toLocaleString()}</div>
                <div style={{ whiteSpace: 'pre-wrap' }}>{n.body}</div>
              </div>
            ))}
            {report.kind === 'app' && (
              <>
                <strong style={{ color: 'var(--ink)', display: 'block', marginTop: 16 }}>Issues ({report.threads.length})</strong>
                {report.threads.length === 0 && <div style={{ color: 'var(--ink-faint)', marginTop: 4 }}>No issues raised.</div>}
                {report.threads.map((t) => (
                  <div key={t.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--rule-soft)' }}>
                    <div><strong>{t.title}</strong> <span className={`tag ${t.status}`}>{t.status}</span></div>
                    {t.messages.map((m, idx) => (
                      <div key={idx} style={{ marginTop: 4, paddingLeft: 10 }}>
                        <span style={{ color: 'var(--ink-faint)' }}>{m.sender_role === 'teacher' ? 'You' : 'Student'}:</span> {m.body}
                      </div>
                    ))}
                  </div>
                ))}
              </>
            )}
            {report.kind === 'manual' && (
              <div style={{ marginTop: 12, fontSize: 12.5, color: 'var(--ink-faint)' }}>
                This student was added manually, so there are no app conversations — notes only.
              </div>
            )}
          </div>
        </div>
      )}

      {selected && !report && (
        <>
          <h3 style={{ fontFamily: 'var(--serif)', fontSize: 16, margin: '22px 0 12px' }}>
            Notes on {student?.full_name}
          </h3>
          {notes.length === 0 ? (
            <div className="empty" style={{ padding: '36px 20px' }}>No notes yet for this student.</div>
          ) : (
            notes.map((n) => (
              <div key={n.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-faint)', marginBottom: 6 }}>{new Date(n.created_at).toLocaleString()}</div>
                  <button className="btn-quiet btn-small" onClick={() => deleteNote(n.id)} style={{ padding: '4px 10px' }}>Delete</button>
                </div>
                <div style={{ whiteSpace: 'pre-wrap', fontSize: 14.5, color: 'var(--ink-soft)', lineHeight: 1.6 }}>{n.body}</div>
              </div>
            ))
          )}
        </>
      )}
    </div>
  );
}
