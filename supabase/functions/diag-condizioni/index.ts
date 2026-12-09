// Diagnostica temporanea dismessa: eliminabile dalla dashboard Supabase.
Deno.serve(() => new Response("gone", { status: 410 }));
