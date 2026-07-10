'use client';
import { useState } from 'react';
import { createClient } from '../../lib/supabaseClient';

export default function Login() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function sendLink() {
    setErr(''); setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined },
    });
    setBusy(false);
    if (error) setErr(error.message);
    else setSent(true);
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
        {sent ? (
          <div className="card">
            <div className="notice ok">Check your email. Tap the link to sign in — no password needed.</div>
            <p style={{ color: 'var(--ink-soft)', fontSize: 13.5 }}>
              Sent to <strong>{email}</strong>. The link opens right back here.
            </p>
          </div>
        ) : (
          <div className="card">
            <div className="field">
              <label htmlFor="email">Your email</label>
              <input id="email" type="email" placeholder="you@example.com"
                value={email} onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && email && sendLink()} />
            </div>
            {err && <div className="notice err">{err}</div>}
            <button onClick={sendLink} disabled={busy || !email}>
              {busy ? 'Sending…' : 'Send me a sign-in link'}
            </button>
            <p style={{ color: 'var(--ink-faint)', fontSize: 12.5, marginTop: 14 }}>
              First time? Signing in creates your account automatically.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
