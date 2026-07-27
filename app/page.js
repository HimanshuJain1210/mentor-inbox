'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '../lib/supabaseClient';

export default function Home() {
  const router = useRouter();
  const [msg, setMsg] = useState('Loading…');

  useEffect(() => {
    const supabase = createClient();
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace('/login'); return; }

      // Ensure a profile row exists for this user.
      const { data: profile } = await supabase
        .from('profiles').select('role').eq('id', user.id).maybeSingle();

      if (!profile) {
        await supabase.from('profiles').insert({ id: user.id, role: 'student' });
        router.replace('/student');
        return;
      }
      router.replace(profile.role === 'teacher' ? '/mentor' : '/student');
    })();
  }, [router]);

  return (
    <div className="page"><div className="page-body" style={{ paddingTop: 80, textAlign: 'center' }}>{msg}</div></div>
  );
}
