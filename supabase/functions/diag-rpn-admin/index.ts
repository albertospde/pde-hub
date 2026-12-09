// diag-rpn-admin: diagnostica temporanea DISATTIVATA (2026-09-25). Eliminabile dalla dashboard Supabase.
Deno.serve(() => new Response(JSON.stringify({ error: "disattivata" }), { status: 410, headers: { "Content-Type": "application/json" } }));
