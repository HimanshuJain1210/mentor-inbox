'use client';
import { useState } from 'react';

export default function AdminPage() {
  const [secret, setSecret] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [teachers, setTeachers] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  // create form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [justCreated, setJustCreated] = useState(null);

  async function call(action, extra = {}) {
    const res = await fetch('/api/admin/teachers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, action, ...extra }),
    });
    return res.json();
  }

  async function unlock() {
    setErr(''); setBusy(true);
    const data = await call('list');
    setBusy(false);
    if (data.error) { setErr(data.error); return; }
    setTeachers(data.teachers || []);
    setUnlocked(true);
  }

  async function createTeacher() {
    setErr(''); setBusy(true); setJustCreated(null);
    const data = await call('create', { name, email, password, code });
    setBusy(false);
    if (data.error) { setErr(data.error); return; }
    setJustCreated(data.teacher);
    setName(''); setEmail(''); setPassword(''); setCode('');
    const list = await call('list');
    setTeachers(list.teachers || []);
  }

  function suggestCode() {
    const base = name.trim().split(/\s+/)[0]?.toUpperCase() || 'TEACHER';
    setCode(`${base}-${Math.floor(1000 + Math.random() * 9000)}`);
  }

  return (
    <div className="shell">
      <header className="masthead">
        <div>
          <h1>Teacher Admin</h1>
          <div className="sub">Create teachers · view codes</div>
        </div>
      </header>
      <div className="content" style={{ maxWidth: 560 }}>
        {!unlocked ? (
          <div className="card" style={{ maxWidth: 420 }}>
            <div className="field">
              <label>Admin password</label>
              <input type="password" value={secret} onChange={(e) => setSecret(e.target.value)}
                placeholder="Your admin secret"
                onKeyDown={(e) => e.key === 'Enter' && secret && unlock()} />
            </div>
            {err && <div className="notice err">{err}</div>}
            <button onClick={unlock} disabled={busy || !secret}>{busy ? 'Checking…' : 'Unlock'}</button>
          </div>
        ) : (
          <>
            {/* Create form */}
            <div className="card">
              <h2 style={{ fontFamily: 'var(--serif)', fontSize: 19, marginBottom: 14 }}>Add a teacher</h2>
              <div className="field">
                <label>Teacher's name</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Priya Verma" />
              </div>
              <div className="field">
                <label>Their email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teacher@example.com" />
              </div>
              <div className="field">
                <label>A password for them</label>
                <input type="text" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="They can change it later" />
                <div style={{ fontSize: 12, color: 'var(--ink-faint)', marginTop: 6 }}>
                  Share this with the teacher so they can log in.
                </div>
              </div>
              <div className="field">
                <label>Join code (students type this)</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input type="text" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. PHYSICS-2027" />
                  <button className="btn-quiet btn-small" onClick={suggestCode} style={{ whiteSpace: 'nowrap' }}>Suggest</button>
                </div>
              </div>
              {err && <div className="notice err">{err}</div>}
              {justCreated && (
                <div className="notice ok">
                  Created <strong>{justCreated.full_name}</strong>. Code: <strong>{justCreated.join_code}</strong><br />
                  Login: {justCreated.email}
                </div>
              )}
              <button onClick={createTeacher} disabled={busy || !name || !email || !password || !code}>
                {busy ? 'Creating…' : 'Create teacher'}
              </button>
            </div>

            {/* List */}
            <h2 style={{ fontFamily: 'var(--serif)', fontSize: 18, margin: '26px 0 14px' }}>Teachers</h2>
            {teachers.length === 0 ? (
              <div className="empty"><div className="big">No teachers yet</div>Add your first one above.</div>
            ) : (
              teachers.map((t) => (
                <div key={t.id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <div className="title" style={{ fontFamily: 'var(--serif)', fontSize: 18, fontWeight: 600 }}>{t.full_name || 'Unnamed'}</div>
                      <div className="issue-meta">
                        <span className="tag batch">{t.join_code || 'no code'}</span>
                        <span>{t.students} student{t.students === 1 ? '' : 's'}</span>
                      </div>
                    </div>
                    <button className="btn-quiet btn-small" onClick={() => navigator.clipboard?.writeText(t.join_code)}>
                      Copy code
                    </button>
                  </div>
                </div>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
}
