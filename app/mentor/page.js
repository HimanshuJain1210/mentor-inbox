'use client';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '../../lib/supabaseClient';
import PushToggle from '../../components/PushToggle';
import TeacherSlots from '../../components/TeacherSlots';
import TeacherNotes from '../../components/TeacherNotes';
import AppShell from '../../components/AppShell';

export default function MentorPage() {
  const router = useRouter();
  const supabase = createClient();

  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [issues, setIssues] = useState([]);
  const [openIssue, setOpenIssue] = useState(null);

  const [batchFilter, setBatchFilter] = useState('all');
  const [studentFilter, setStudentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('open');
  const [report, setReport] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [mtab, setMtab] = useState('issues'); // 'issues' | 'sessions'

  async function generateReport() {
    setReportBusy(true); setReport(''); setShowReport(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/batch-report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({ batch: batchFilter }),
      });
      const data = await res.json();
      setReport(res.ok ? data.report : (data.error || 'Could not generate report.'));
    } catch (e) {
      setReport('Could not reach the AI service.');
    }
    setReportBusy(false);
  }

  function downloadReport() {
    const scope = batchFilter === 'all' ? 'all-batches' : batchFilter.replace(/\s+/g, '-');
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `report-${scope}-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace('/login'); return; }

    const { data: prof } = await supabase
      .from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (!prof || prof.role !== 'teacher') { setDenied(true); setLoading(false); return; }
    setMe(prof);

    const { data: iss } = await supabase
      .from('issues').select('*').order('updated_at', { ascending: false });
    setIssues(iss || []);
    setLoading(false);
  }, [router, supabase]);

  useEffect(() => { load(); }, [load]);

  const batches = useMemo(
    () => ['all', ...Array.from(new Set(issues.map((i) => i.batch)))], [issues]);
  const students = useMemo(
    () => ['all', ...Array.from(new Set(issues.map((i) => i.student_name)))], [issues]);

  const filtered = issues.filter((i) =>
    (batchFilter === 'all' || i.batch === batchFilter) &&
    (studentFilter === 'all' || i.student_name === studentFilter) &&
    (statusFilter === 'all' || i.status === statusFilter));

  async function signOut() { await supabase.auth.signOut(); router.replace('/login'); }

  if (loading) return <Shell><div className="content" style={{ paddingTop: 60 }}>Loading…</div></Shell>;
  if (denied) return (
    <Shell><div className="content" style={{ paddingTop: 40 }}>
      <div className="notice err">This is the teacher view. Your account isn't set as a teacher.
      See the setup notes to set your account as a teacher, or go to <a href="/student">the student view</a>.</div>
    </div></Shell>
  );

  if (openIssue) {
    return <Thread issue={openIssue} me={me} onBack={() => { setOpenIssue(null); load(); }} onSignOut={signOut} />;
  }

  const openCount = issues.filter((i) => i.status === 'open').length;

  return (
    <AppShell
      title="Mentor Inbox"
      subtitle="Every student. One desk."
      who={`${me.full_name || 'Teacher'} · teacher`}
      onSignOut={signOut}
      active={mtab}
      onSelect={setMtab}
      tabs={[
        { key: 'issues', label: 'Issues', icon: '✉️' },
        { key: 'sessions', label: 'Slots', icon: '📅' },
        { key: 'notes', label: 'Notes', icon: '📝' },
      ]}
    >
      <PushToggle userId={me.id} />

      {mtab === 'sessions' ? (
        <TeacherSlots teacherId={me.id} />
      ) : mtab === 'notes' ? (
        <TeacherNotes teacherId={me.id} />
      ) : (
      <>
      <div className="issue-meta" style={{ marginBottom: 18 }}>
        <span className="tag open">{openCount} open</span>
        <span>{issues.length} total</span>
      </div>

      <div className="toolbar">
        <Select label="Status" value={statusFilter} setValue={setStatusFilter}
          options={['open', 'resolved', 'all']} />
        <Select label="Batch" value={batchFilter} setValue={setBatchFilter} options={batches} />
        <Select label="Student" value={studentFilter} setValue={setStudentFilter} options={students} />
      </div>

      <div style={{ marginBottom: 20 }}>
        <button className="btn-small" onClick={generateReport} disabled={reportBusy}>
          {reportBusy ? 'Analysing…' : `📊 Full AI report${batchFilter !== 'all' ? ` · ${batchFilter}` : ' · all batches'}`}
        </button>
        <div style={{ fontSize: 12, color: 'var(--ink-faint)', marginTop: 6 }}>
          Covers open + resolved issues, recurring themes, and resolution patterns.
        </div>
      </div>

      {showReport && (
        <div className="card" style={{ borderLeft: '3px solid var(--accent)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
            <strong style={{ fontFamily: 'var(--serif)', fontSize: 17 }}>
              Report · {batchFilter === 'all' ? 'All batches' : batchFilter}
            </strong>
            <div style={{ display: 'flex', gap: 8 }}>
              {report && !reportBusy && <button className="btn-quiet btn-small" onClick={downloadReport}>Download</button>}
              <button className="btn-quiet btn-small" onClick={() => setShowReport(false)}>Close</button>
            </div>
          </div>
          {reportBusy ? (
            <div style={{ color: 'var(--ink-faint)', fontSize: 14 }}>Reading the issues and writing your report…</div>
          ) : (
            <div style={{ whiteSpace: 'pre-wrap', fontSize: 14, lineHeight: 1.6, color: 'var(--ink-soft)' }}>{report}</div>
          )}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="empty"><div className="big">Nothing here</div>No issues match these filters.</div>
      ) : (
        filtered.map((i) => (
          <div key={i.id} className="card issue-row" onClick={() => setOpenIssue(i)}>
            <div className="title">{i.title}</div>
            <div className="issue-meta">
              <span className={`tag ${i.status}`}>{i.status}</span>
              <span className="tag batch">{i.batch}</span>
              <span><strong style={{ color: 'var(--ink-soft)' }}>{i.student_name}</strong></span>
              <span>· {new Date(i.updated_at).toLocaleString()}</span>
            </div>
          </div>
        ))
      )}
      </>
      )}
    </AppShell>
  );
}

function Select({ label, value, setValue, options }) {
  return (
    <div>
      <label style={{ marginBottom: 4 }}>{label}</label>
      <select value={value} onChange={(e) => setValue(e.target.value)}>
        {options.map((o) => <option key={o} value={o}>{o === 'all' ? 'All' : o}</option>)}
      </select>
    </div>
  );
}

function Shell({ children, who, onSignOut }) {
  return (
    <div className="page">
      <header className="page-head">
        <h1>Mentor Inbox</h1>
        <div className="sub">Every student. One desk.</div>
        {who && (
          <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', marginTop: 8, textTransform: 'none', letterSpacing: 0 }}>
            {who} · <a onClick={onSignOut} style={{ cursor: 'pointer' }}>Sign out</a>
          </div>
        )}
      </header>
      <div className="page-body">{children}</div>
    </div>
  );
}

function Thread({ issue, me, onBack, onSignOut }) {
  const supabase = createClient();
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(issue.status);
  const [suggestions, setSuggestions] = useState([]);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiErr, setAiErr] = useState('');

  async function getSuggestions() {
    setAiBusy(true); setAiErr(''); setSuggestions([]);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/suggest-replies', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({ issueId: issue.id }),
      });
      const data = await res.json();
      if (!res.ok) { setAiErr(data.error || 'Could not get suggestions.'); }
      else setSuggestions(data.options || []);
    } catch (e) {
      setAiErr('Could not reach the AI service.');
    }
    setAiBusy(false);
  }

  const load = useCallback(async () => {
    const { data } = await supabase.from('messages')
      .select('*').eq('issue_id', issue.id).order('created_at', { ascending: true });
    setMessages(data || []);
  }, [issue.id, supabase]);

  useEffect(() => { load(); }, [load]);

  async function send() {
    setBusy(true);
    await supabase.from('messages').insert({
      issue_id: issue.id, sender_id: me.id, sender_role: 'teacher', body: reply.trim(),
    });
    await supabase.from('issues').update({ updated_at: new Date().toISOString() }).eq('id', issue.id);
    setReply(''); setBusy(false); load();
  }

  async function toggleStatus() {
    const next = status === 'open' ? 'resolved' : 'open';
    await supabase.from('issues').update({ status: next, updated_at: new Date().toISOString() }).eq('id', issue.id);
    setStatus(next);
  }

  return (
    <Shell who={`${me.full_name || 'Mentor'} · mentor`} onSignOut={onSignOut}>
      <a className="backlink" onClick={onBack} style={{ cursor: 'pointer' }}>← All issues</a>
      <div className="issue-meta" style={{ marginBottom: 8 }}>
        <span className={`tag ${status}`}>{status}</span>
        <span className="tag batch">{issue.batch}</span>
        <span><strong style={{ color: 'var(--ink-soft)' }}>{issue.student_name}</strong></span>
      </div>
      <h2 style={{ fontFamily: 'var(--serif)', fontSize: 22, marginBottom: 20 }}>{issue.title}</h2>

      {messages.map((m) => (
        <div key={m.id} className={`bubble from-${m.sender_role}`}>
          <div className="meta">{m.sender_role === 'teacher' ? 'You' : issue.student_name} · {new Date(m.created_at).toLocaleString()}</div>
          <p>{m.body}</p>
        </div>
      ))}

      <div className="card" style={{ marginTop: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
          <label style={{ margin: 0 }}>Reply to {issue.student_name}</label>
          <button className="btn-quiet btn-small" onClick={getSuggestions} disabled={aiBusy}>
            {aiBusy ? 'Thinking…' : '✨ Suggest replies'}
          </button>
        </div>

        {aiErr && <div className="notice err">{aiErr}</div>}

        {suggestions.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 12, color: 'var(--ink-faint)', marginBottom: 8, fontWeight: 600 }}>
              Tap one to use it, then edit before sending:
            </div>
            {suggestions.map((s, idx) => (
              <div key={idx} onClick={() => { setReply(s); setSuggestions([]); }}
                className="card" style={{ cursor: 'pointer', padding: '12px 14px', marginBottom: 8, background: 'var(--paper-2)' }}>
                <div style={{ fontSize: 11, color: 'var(--accent-deep)', fontWeight: 700, marginBottom: 5 }}>OPTION {idx + 1}</div>
                <div style={{ fontSize: 14, color: 'var(--ink-soft)', lineHeight: 1.5 }}>{s}</div>
              </div>
            ))}
          </div>
        )}

        <div className="field" style={{ marginBottom: 12 }}>
          <textarea value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Type your reply…" />
        </div>
        <div style={{ display: 'flex', gap: 10 }} className="btn-row">
          <button onClick={send} disabled={busy || !reply}>{busy ? 'Sending…' : 'Send reply'}</button>
          <button className="btn-quiet" onClick={toggleStatus}>
            {status === 'open' ? 'Mark resolved' : 'Reopen'}
          </button>
        </div>
      </div>
    </Shell>
  );
}
