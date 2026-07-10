'use client';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '../../lib/supabaseClient';
import PushToggle from '../../components/PushToggle';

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

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace('/login'); return; }

    const { data: prof } = await supabase
      .from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (!prof || prof.role !== 'mentor') { setDenied(true); setLoading(false); return; }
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
      <div className="notice err">This is the mentor view. Your account isn't set as mentor.
      See the setup notes to promote your account, or go to <a href="/student">the student view</a>.</div>
    </div></Shell>
  );

  if (openIssue) {
    return <Thread issue={openIssue} me={me} onBack={() => { setOpenIssue(null); load(); }} onSignOut={signOut} />;
  }

  const openCount = issues.filter((i) => i.status === 'open').length;

  return (
    <Shell who={`${me.full_name || 'Mentor'} · mentor`} onSignOut={signOut}>
      <PushToggle userId={me.id} />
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
    </Shell>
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
    <div className="shell">
      <header className="masthead">
        <div>
          <h1>Mentor Inbox</h1>
          <div className="sub">Every student. One desk.</div>
        </div>
        {who && (
          <div className="who">{who}<br />
            <a onClick={onSignOut} style={{ cursor: 'pointer', fontSize: 12 }}>Sign out</a>
          </div>
        )}
      </header>
      <div className="content">{children}</div>
    </div>
  );
}

function Thread({ issue, me, onBack, onSignOut }) {
  const supabase = createClient();
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(issue.status);

  const load = useCallback(async () => {
    const { data } = await supabase.from('messages')
      .select('*').eq('issue_id', issue.id).order('created_at', { ascending: true });
    setMessages(data || []);
  }, [issue.id, supabase]);

  useEffect(() => { load(); }, [load]);

  async function send() {
    setBusy(true);
    await supabase.from('messages').insert({
      issue_id: issue.id, sender_id: me.id, sender_role: 'mentor', body: reply.trim(),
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
          <div className="meta">{m.sender_role === 'mentor' ? 'You' : issue.student_name} · {new Date(m.created_at).toLocaleString()}</div>
          <p>{m.body}</p>
        </div>
      ))}

      <div className="card" style={{ marginTop: 20 }}>
        <div className="field">
          <label>Reply to {issue.student_name}</label>
          <textarea value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Type your reply…" />
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={send} disabled={busy || !reply}>{busy ? 'Sending…' : 'Send reply'}</button>
          <button className="btn-quiet" onClick={toggleStatus}>
            {status === 'open' ? 'Mark resolved' : 'Reopen'}
          </button>
        </div>
      </div>
    </Shell>
  );
}
