'use client';
import { useState } from 'react';
import { createClient } from '../../lib/supabaseClient';

export default function Login() {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setErr(''); setBusy(true);
    const supabase = createClient();
    const creds = { email: email.trim(), password };

    const { error } = mode === 'signup'
      ? await supabase.auth.signUp(creds)
      : await supabase.auth.signInWithPassword(creds);

    setBusy(false);
    if (error) { setErr(error.message); return; }
    // Signed in — send them to the router page which picks student/mentor.
    window.location.href = '/';
  }

  return (
    <div className="shell">
      <header className="masthead">
        <div>
          <h1>Mentor Inbox</h1>
          <div className="sub">A private line to your mentor</div>
        </div>
      </header>
      <div className="content" style={{ maxWidth: 440 }}>
        <div className="card">
          <h2 style={{ fontFamily: 'var(--serif)', fontSize: 20, marginBottom: 6 }}>
            {mode === 'signup' ? 'Create your account' : 'Sign in'}
          </h2>
          <p style={{ color: 'var(--ink-soft)', fontSize: 13.5, marginBottom: 18 }}>
            {mode === 'signup'
              ? 'Pick a password you\'ll remember. No email confirmation needed.'
              : 'Enter your email and password.'}
          </p>

          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" placeholder="you@example.com"
              value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" placeholder="At least 6 characters"
              value={password} onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && email && password && submit()} />
          </div>

          {err && <div className="notice err">{err}</div>}

          <button onClick={submit} disabled={busy || !email || !password}>
            {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
          </button>

          <p style={{ color: 'var(--ink-faint)', fontSize: 12.5, marginTop: 14 }}>
            {mode === 'signup' ? (
              <>Already have an account?{' '}
                <a onClick={() => { setMode('signin'); setErr(''); }} style={{ cursor: 'pointer' }}>Sign in</a>
              </>
            ) : (
              <>First time here?{' '}
                <a onClick={() => { setMode('signup'); setErr(''); }} style={{ cursor: 'pointer' }}>Create an account</a>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
