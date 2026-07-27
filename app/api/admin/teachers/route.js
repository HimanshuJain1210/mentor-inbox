import { createClient } from '@supabase/supabase-js';

// POST /api/admin/teachers
// Protected by ADMIN_SECRET (only you know it). Creates a teacher account
// with an auto-generated join code, or lists existing teachers.
//
// Body:
//   { secret, action: 'list' }
//   { secret, action: 'create', email, password, name, code }

function admin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY // server-only, never exposed
  );
}

export async function POST(request) {
  try {
    const body = await request.json();
    if (!process.env.ADMIN_SECRET || body.secret !== process.env.ADMIN_SECRET) {
      return json({ error: 'Wrong admin password.' }, 401);
    }

    const supabase = admin();

    if (body.action === 'list') {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, join_code, created_at')
        .eq('role', 'teacher')
        .order('created_at', { ascending: true });
      if (error) return json({ error: error.message }, 500);

      // Count students per teacher.
      const withCounts = await Promise.all((data || []).map(async (t) => {
        const { count } = await supabase
          .from('profiles').select('id', { count: 'exact', head: true })
          .eq('teacher_id', t.id);
        return { ...t, students: count || 0 };
      }));
      return json({ teachers: withCounts });
    }

    if (body.action === 'create') {
      const { email, password, name, code } = body;
      if (!email || !password || !name || !code) {
        return json({ error: 'Fill in name, email, password, and code.' }, 400);
      }

      // Make sure the code isn't taken.
      const { data: existing } = await supabase
        .from('profiles').select('id').eq('join_code', code.trim()).maybeSingle();
      if (existing) return json({ error: 'That code is already in use. Pick another.' }, 400);

      // Create the auth user (email confirmed immediately).
      const { data: created, error: cErr } = await supabase.auth.admin.createUser({
        email: email.trim(),
        password,
        email_confirm: true,
      });
      if (cErr) return json({ error: cErr.message }, 400);

      const uid = created.user.id;

      // Create/patch their profile as a teacher with the code.
      const { error: pErr } = await supabase.from('profiles').upsert({
        id: uid,
        full_name: name.trim(),
        role: 'teacher',
        join_code: code.trim(),
      });
      if (pErr) return json({ error: pErr.message }, 500);

      return json({ ok: true, teacher: { id: uid, full_name: name.trim(), join_code: code.trim(), email: email.trim() } });
    }

    return json({ error: 'Unknown action.' }, 400);
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status, headers: { 'Content-Type': 'application/json' },
  });
}
