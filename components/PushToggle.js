'use client';
import { useEffect, useState } from 'react';
import { pushSupported, registerSW, currentPermission, enablePush, disablePush } from '../lib/push';

export default function PushToggle({ userId }) {
  const [state, setState] = useState('checking'); // checking|unsupported|off|on|denied|busy
  const [note, setNote] = useState('');

  useEffect(() => {
    (async () => {
      if (!pushSupported()) { setState('unsupported'); return; }
      await registerSW();
      const perm = await currentPermission();
      if (perm === 'denied') setState('denied');
      else if (perm === 'granted') {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        setState(sub ? 'on' : 'off');
      } else setState('off');
    })();
  }, []);

  async function turnOn() {
    setState('busy'); setNote('');
    const res = await enablePush(userId);
    if (res.ok) setState('on');
    else {
      setState(res.reason === 'denied' ? 'denied' : 'off');
      if (res.reason === 'unsupported') setNote('This browser can\'t do notifications. On iPhone, install the app first (Share → Add to Home Screen), then open it and try again.');
    }
  }

  async function turnOff() {
    setState('busy');
    await disablePush(userId);
    setState('off');
  }

  if (state === 'checking' || state === 'unsupported') return null;

  if (state === 'denied') {
    return (
      <div className="push-banner">
        <span className="txt">Notifications are blocked in your browser settings. Enable them for this site to get alerts.</span>
      </div>
    );
  }

  return (
    <div className="push-banner">
      <span className="txt">
        {state === 'on'
          ? 'Notifications are on — you\'ll be alerted on new messages.'
          : 'Get notified when a new message arrives.'}
      </span>
      {state === 'on' ? (
        <button className="btn-quiet btn-small" onClick={turnOff}>Turn off</button>
      ) : (
        <button className="btn-small" onClick={turnOn} disabled={state === 'busy'}>
          {state === 'busy' ? 'Enabling…' : 'Enable notifications'}
        </button>
      )}
      {note && <div className="notice info" style={{ width: '100%', marginTop: 8, marginBottom: 0 }}>{note}</div>}
    </div>
  );
}
