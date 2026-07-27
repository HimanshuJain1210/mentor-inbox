import { createClient } from '@supabase/supabase-js';

// POST /api/batch-report
// Body: { batch }  ("all" for every batch)
// Returns: { report }
// Mentor-only. Analyses BOTH open and resolved issues, full threads,
// recurring themes, and the mentor's resolution patterns.

export async function POST(request) {
  try {
    const { batch } = await request.json();

    const token = (request.headers.get('authorization') || '').replace('Bearer ', '');
    if (!token) return json({ error: 'not authenticated' }, 401);

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { global: { headers: { Authorization: `Bearer ${token}` } } }
    );
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return json({ error: 'not authenticated' }, 401);

    const { data: profile } = await supabase
      .from('profiles').select('role').eq('id', user.id).maybeSingle();
    if (!profile || profile.role !== 'teacher') return json({ error: 'mentor only' }, 403);

    // Pull ALL issues (open + resolved) for the batch.
    let q = supabase.from('issues').select('id, title, batch, student_name, status, created_at');
    if (batch && batch !== 'all') q = q.eq('batch', batch);
    const { data: issues } = await q.order('created_at', { ascending: false });

    if (!issues || issues.length === 0) {
      return json({ report: 'No issues found for this selection yet.' });
    }

    // Pull FULL threads for every issue so the AI can see how things were resolved.
    const ids = issues.map((i) => i.id);
    const { data: allMsgs } = await supabase
      .from('messages').select('issue_id, sender_role, body, created_at')
      .in('issue_id', ids).order('created_at', { ascending: true });

    const msgsByIssue = {};
    (allMsgs || []).forEach((m) => {
      (msgsByIssue[m.issue_id] = msgsByIssue[m.issue_id] || []).push(m);
    });

    // Build a compact but complete picture per issue.
    const blocks = issues.map((i, n) => {
      const thread = (msgsByIssue[i.id] || [])
        .map((m) => `  ${m.sender_role === 'teacher' ? 'Mentor' : 'Student'}: ${m.body}`)
        .join('\n');
      const replies = (msgsByIssue[i.id] || []).filter((m) => m.sender_role === 'teacher').length;
      return `ISSUE ${n + 1} [${i.batch}] ${i.student_name} — "${i.title}"
Status: ${i.status.toUpperCase()} | Mentor replies: ${replies}
Thread:
${thread || '  (no messages)'}`;
    }).join('\n\n');

    const openCount = issues.filter((i) => i.status === 'open').length;
    const resolvedCount = issues.filter((i) => i.status === 'resolved').length;
    const scope = batch && batch !== 'all' ? `batch "${batch}"` : 'all batches';

    const prompt = `You are an analytics assistant to a mentor. Below are student issues from ${scope}, including BOTH open and resolved ones, with their full conversation threads.

Totals: ${issues.length} issues (${openCount} open, ${resolvedCount} resolved).

${blocks}

Write a clear, skimmable report with these sections:

**1. Snapshot**
Counts of open vs resolved, and overall health in one or two lines.

**2. Recurring themes**
Group similar problems across students — INCLUDING resolved ones. Call out any topic that keeps coming up even after being resolved before (e.g. "3 students asked about X across the term"). These recurring patterns are the most valuable insight — they suggest something worth addressing at the group level.

**3. Students needing attention**
Anyone with multiple issues, long unresolved threads, or a stuck/frustrated tone.

**4. Your resolution patterns**
Looking at the resolved threads, briefly characterise HOW issues get solved here — e.g. quick single replies vs long back-and-forth, which topics resolve fast vs drag on. Note anything the mentor could reuse or improve.

**5. Suggested actions**
2–4 concrete next steps, prioritising the recurring themes from section 2.

Rules: Base everything ONLY on the data above. Do NOT invent students, issues, or numbers. Use plain headings and short bullets. Keep it concise.`;

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.4,
      }),
    });

    if (!groqRes.ok) {
      const t = await groqRes.text();
      return json({ error: 'AI request failed', detail: t }, 502);
    }
    const data = await groqRes.json();
    const report = data.choices?.[0]?.message?.content || 'Could not generate a report.';
    return json({ report });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status, headers: { 'Content-Type': 'application/json' },
  });
}
