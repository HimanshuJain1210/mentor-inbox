'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '../../lib/supabaseClient';
import PushToggle from '../../components/PushToggle';
import StudentContent from '../../components/StudentContent';
import StudentBooking from '../../components/StudentBooking';

export default function StudentPage() {
  const router = useRouter();
  const supabase = createClient();

  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const [issues, setIssues] = useState([]);
  const [openIssue, setOpenIssue] = useState(null); // issue object when viewing a thread
  const [view, setView] = useState('issues'); // 'issues' | 'learn'

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace('/login'); return; }
    setUser(user);

    const { data: prof } = await supabase
      .from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (!prof) {
      await supabase.from('profiles').insert({ id: user.id, role: 'student' });
      setProfile({ id: user.id, role: 'student', full_name: null, batch: null });
    } else {
      if (prof.role === 'teacher') { router.replace('/mentor'); return; }
      setProfile(prof);
    }

    const { data: iss } = await supabase
      .from('issues').select('*').order('updated_at', { ascending: false });
    setIssues(iss || []);
    setLoading(false);
  }, [router, supabase]);

  useEffect(() => { load(); }, [load]);

  async function signOut() {
    await supabase.auth.signOut();
    router.replace('/login');
  }

  if (loading) return <Shell><div className="content" style={{ paddingTop: 60 }}>Loading…</div></Shell>;

  // Need name + batch + a linked teacher before anything else.
  if (!profile?.full_name || !profile?.batch || !profile?.teacher_id) {
    return <ProfileSetup user={user} onDone={load} />;
  }

  if (openIssue) {
    return <Thread issue={openIssue} me={profile} onBack={() => { setOpenIssue(null); load(); }} />;
  }

  return (
    <Shell who={`${profile.full_name} · ${profile.batch}`} onSignOut={signOut}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
        <button onClick={() => setView('issues')} className={view === 'issues' ? '' : 'btn-quiet'} style={{ flex: 1, padding: '10px 12px', fontSize: 14, minWidth: 90 }}>My Issues</button>
        <button onClick={() => setView('sessions')} className={view === 'sessions' ? '' : 'btn-quiet'} style={{ flex: 1, padding: '10px 12px', fontSize: 14, minWidth: 90 }}>Book a Session</button>
        <button onClick={() => setView('learn')} className={view === 'learn' ? '' : 'btn-quiet'} style={{ flex: 1, padding: '10px 12px', fontSize: 14, minWidth: 90 }}>Learn &amp; Grow</button>
      </div>

      {view === 'learn' ? (
        <StudentContent />
      ) : view === 'sessions' ? (
        <StudentBooking profile={profile} />
      ) : (
        <>
          <PushToggle userId={profile.id} />
          <NewIssue profile={profile} onCreated={load} />
          <h2 style={{ fontFamily: 'var(--serif)', fontSize: 18, margin: '26px 0 14px' }}>Your issues</h2>
          {issues.length === 0 ? (
            <div className="empty">
              <div className="big">No issues yet</div>
              Raise your first one above. Only you and your mentor can see it.
            </div>
          ) : (
            issues.map((i) => (
              <div key={i.id} className="card issue-row" onClick={() => setOpenIssue(i)}>
                <div className="title">{i.title}</div>
                <div className="issue-meta">
                  <span className={`tag ${i.status}`}>{i.status}</span>
                  <span>{new Date(i.updated_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))
          )}
        </>
      )}
    </Shell>
  );
}

function Shell({ children, who, onSignOut }) {
  return (
    <div className="shell">
      <header className="masthead">
        <div>
          <h1>Mentor Inbox</h1>
          <div className="sub">A private line to your mentor</div>
        </div>
        {who && (
          <div className="who">
            {who}<br />
            <a onClick={onSignOut} style={{ cursor: 'pointer', fontSize: 12 }}>Sign out</a>
          </div>
        )}
      </header>
      <div className="content">{children}</div>
    </div>
  );
}

function ProfileSetup({ user, onDone }) {
  const supabase = createClient();
  const [name, setName] = useState('');
  const [batch, setBatch] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function save() {
    setErr(''); setBusy(true);

    // Resolve the join code to a teacher id.
    const { data: teacherId, error: codeErr } = await supabase
      .rpc('teacher_for_code', { code: code.trim() });

    if (codeErr) { setErr(codeErr.message); setBusy(false); return; }
    if (!teacherId) { setErr('That teacher code isn\'t valid. Check with your teacher.'); setBusy(false); return; }

    const { error } = await supabase.from('profiles')
      .update({ full_name: name.trim(), batch: batch.trim(), teacher_id: teacherId })
      .eq('id', user.id);
    setBusy(false);
    if (error) setErr(error.message); else onDone();
  }

  return (
    <Shell>
      <div className="card" style={{ maxWidth: 440 }}>
        <h2 style={{ fontFamily: 'var(--serif)', fontSize: 20, marginBottom: 6 }}>One-time setup</h2>
        <p style={{ color: 'var(--ink-soft)', fontSize: 13.5, marginBottom: 18 }}>
          Your teacher sees this with every issue you raise.
        </p>
        <div className="field">
          <label>Full name</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Aarav Sharma" />
        </div>
        <div className="field">
          <label>Batch</label>
          <input type="text" value={batch} onChange={(e) => setBatch(e.target.value)} placeholder="e.g. JEE 2027 - Alpha" />
        </div>
        <div className="field">
          <label>Teacher code</label>
          <input type="text" value={code} onChange={(e) => setCode(e.target.value)} placeholder="The code your teacher gave you" />
          <div style={{ fontSize: 12, color: 'var(--ink-faint)', marginTop: 6 }}>
            This links you to your teacher. It can't be changed later.
          </div>
        </div>
        {err && <div className="notice err">{err}</div>}
        <button onClick={save} disabled={busy || !name || !batch || !code}>{busy ? 'Saving…' : 'Save & continue'}</button>
      </div>
    </Shell>
  );
}

function NewIssue({ profile, onCreated }) {
  const supabase = createClient();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit() {
    setErr(''); setBusy(true);
    const { data: issue, error } = await supabase.from('issues').insert({
      student_id: profile.id,
      teacher_id: profile.teacher_id,
      student_name: profile.full_name,
      batch: profile.batch,
      title: title.trim(),
    }).select().single();

    if (error) { setErr(error.message); setBusy(false); return; }

    await supabase.from('messages').insert({
      issue_id: issue.id,
      sender_id: profile.id,
      sender_role: 'student',
      body: body.trim(),
    });
    setBusy(false); setTitle(''); setBody(''); onCreated();
  }

  return (
    <div className="card">
      <h2 style={{ fontFamily: 'var(--serif)', fontSize: 18, marginBottom: 12 }}>Raise a new issue</h2>
      <div className="field">
        <label>What's it about?</label>
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short title — e.g. Stuck on SN1 vs SN2" />
      </div>
      <div className="field">
        <label>Describe it</label>
        <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Explain the problem in your own words." />
      </div>
      {err && <div className="notice err">{err}</div>}
      <button onClick={submit} disabled={busy || !title || !body}>{busy ? 'Sending…' : 'Send to mentor'}</button>
    </div>
  );
}

function Thread({ issue, me, onBack }) {
  const supabase = createClient();
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.from('messages')
      .select('*').eq('issue_id', issue.id).order('created_at', { ascending: true });
    setMessages(data || []);
  }, [issue.id, supabase]);

  useEffect(() => { load(); }, [load]);

  async function send() {
    setBusy(true);
    await supabase.from('messages').insert({
      issue_id: issue.id, sender_id: me.id, sender_role: 'student', body: reply.trim(),
    });
    await supabase.from('issues').update({ updated_at: new Date().toISOString() }).eq('id', issue.id);
    setReply(''); setBusy(false); load();
  }

  return (
    <Shell who={`${me.full_name} · ${me.batch}`}>
      <a className="backlink" onClick={onBack} style={{ cursor: 'pointer' }}>← All issues</a>
      <div style={{ marginBottom: 8 }}>
        <span className={`tag ${issue.status}`}>{issue.status}</span>
      </div>
      <h2 style={{ fontFamily: 'var(--serif)', fontSize: 22, marginBottom: 20 }}>{issue.title}</h2>
      {messages.map((m) => (
        <div key={m.id} className={`bubble from-${m.sender_role}`}>
          <div className="meta">{m.sender_role === 'teacher' ? 'Mentor' : 'You'} · {new Date(m.created_at).toLocaleString()}</div>
          <p>{m.body}</p>
        </div>
      ))}
      {issue.status === 'open' ? (
        <div className="card" style={{ marginTop: 20 }}>
          <div className="field">
            <label>Add to this thread</label>
            <textarea value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Type your reply…" />
          </div>
          <button onClick={send} disabled={busy || !reply}>{busy ? 'Sending…' : 'Send'}</button>
        </div>
      ) : (
        <div className="notice ok" style={{ marginTop: 20 }}>Your mentor marked this resolved.</div>
      )}
    </Shell>
  );
}
