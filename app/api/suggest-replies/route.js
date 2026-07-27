import { createClient } from '@supabase/supabase-js';

// POST /api/suggest-replies
// Body: { issueId }  (auth token in Authorization header)
// Returns: { options: [ "...", "...", "..." ] }
// Mentor-only: verifies the caller is a mentor before doing anything.

export async function POST(request) {
  try {
    const { issueId } = await request.json();
    if (!issueId) return json({ error: 'missing issueId' }, 400);

    const token = (request.headers.get('authorization') || '').replace('Bearer ', '');
    if (!token) return json({ error: 'not authenticated' }, 401);

    // Verify the user and that they are a mentor, using their token.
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

    // Load the thread (RLS allows the mentor to read it).
    const { data: issue } = await supabase
      .from('issues').select('title, student_name').eq('id', issueId).single();
    const { data: messages } = await supabase
      .from('messages').select('sender_role, body').eq('issue_id', issueId)
      .order('created_at', { ascending: true });

    const transcript = (messages || [])
      .map((m) => `${m.sender_role === 'teacher' ? 'Mentor' : 'Student'}: ${m.body}`)
      .join('\n');

    const prompt = `You are helping a mentor reply to a student. The student's name is ${issue.student_name}. The issue title is "${issue.title}".

Conversation so far:
${transcript}

Write THREE distinct reply options the mentor could send to the student. Requirements:
- Each option is a complete, ready-to-send reply (the mentor may edit it).
- Warm, encouraging, respectful — the mentor is a caring guide, not a robot.
- Directly address the student's actual question or problem. If it is a knowledge question, answer it clearly.
- Vary the three: e.g. one concise and direct, one warmer/more detailed, one that asks a clarifying question to understand better.
- Do NOT invent facts, fake statistics, or fake anecdotes.
- Keep each reply under 120 words.

Return ONLY valid JSON in exactly this shape, no markdown, no preamble:
{"options": ["reply one", "reply two", "reply three"]}`;

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        response_format: { type: 'json_object' },
      }),
    });

    if (!groqRes.ok) {
      const t = await groqRes.text();
      return json({ error: 'AI request failed', detail: t }, 502);
    }
    const data = await groqRes.json();
    let parsed = { options: [] };
    try { parsed = JSON.parse(data.choices[0].message.content); } catch (_) {}
    const options = Array.isArray(parsed.options) ? parsed.options.slice(0, 3) : [];
    return json({ options });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status, headers: { 'Content-Type': 'application/json' },
  });
}
