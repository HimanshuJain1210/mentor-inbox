// Supabase Edge Function: send-push
// Triggered by a Database Webhook on INSERT into "messages".
// Sends a web push to the OTHER party in the issue thread.

import webpush from 'https://esm.sh/web-push@3.6.7';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const VAPID_PUBLIC = Deno.env.get('VAPID_PUBLIC_KEY')!;
const VAPID_PRIVATE = Deno.env.get('VAPID_PRIVATE_KEY')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

webpush.setVapidDetails('mailto:you@example.com', VAPID_PUBLIC, VAPID_PRIVATE);

const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

Deno.serve(async (req) => {
  try {
    const payload = await req.json();
    const table = payload.table; // 'messages' or 'slots'

    let targetUserIds: string[] = [];
    let title = '', body = '';

    if (table === 'slots') {
      // A booking (or cancel). Notify the teacher when a slot gets booked.
      const rec = payload.record || {};
      const old = payload.old_record || {};
      const justBooked = !old.student_id && rec.student_id;
      if (!justBooked) return new Response('not a new booking', { status: 200 });
      targetUserIds = [rec.teacher_id];
      const when = new Date(rec.starts_at).toLocaleString();
      title = `Session booked · ${rec.student_name}`;
      body = rec.note ? `${when} — "${rec.note}"` : when;
    } else {
      // messages (default)
      const msg = payload.record;

      const { data: issue } = await admin
        .from('issues').select('student_id, teacher_id, student_name, title').eq('id', msg.issue_id).single();
      if (!issue) return new Response('no issue', { status: 200 });

      if (msg.sender_role === 'student') {
        targetUserIds = [issue.teacher_id];
        title = `New message · ${issue.student_name}`;
        body = issue.title;
      } else {
        targetUserIds = [issue.student_id];
        title = 'Reply from your teacher';
        body = issue.title;
      }
    }
    if (targetUserIds.length === 0) return new Response('no targets', { status: 200 });

    const { data: subs } = await admin
      .from('push_subscriptions').select('*').in('user_id', targetUserIds);

    const notif = JSON.stringify({ title, body, url: '/', tag: `notif-${Date.now()}` });

    await Promise.all((subs || []).map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          notif
        );
      } catch (err: any) {
        // Clean up dead subscriptions (410/404).
        if (err?.statusCode === 410 || err?.statusCode === 404) {
          await admin.from('push_subscriptions').delete().eq('endpoint', s.endpoint);
        }
      }
    }));

    return new Response('sent', { status: 200 });
  } catch (e) {
    return new Response(`error: ${e}`, { status: 200 });
  }
});
