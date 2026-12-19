import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  const url = Deno.env.get('SUPABASE_URL');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anon || !service) return json({ error: 'not_configured' }, 503);
  const authorization = request.headers.get('Authorization') || '';
  if (!authorization.startsWith('Bearer ')) return json({ error: 'unauthorized' }, 401);
  const verifier = createClient(url, anon, { auth: { persistSession: false } });
  const { data, error } = await verifier.auth.getUser(authorization.slice(7));
  if (error || !data.user) return json({ error: 'unauthorized' }, 401);
  const userId = data.user.id;
  const admin = createClient(url, service, { auth: { persistSession: false } });
  const { data: memberships, error: membershipError } = await admin.from('family_members').select('family_id').eq('user_id', userId);
  if (membershipError) return json({ error: 'read_failed' }, 503);
  const mediaPaths = new Set<string>();
  for (const { family_id } of memberships || []) {
    const { data: members, error: membersError } = await admin.from('family_members').select('user_id').eq('family_id', family_id);
    if (membersError) return json({ error: 'read_failed' }, 503);
    const hasSurvivor = (members || []).some(member => member.user_id !== userId);
    for (let start = 0; ; start += 100) {
      let query = admin.from('answer_media').select('storage_path').eq('family_id', family_id)
        .order('storage_path').range(start, start + 99);
      if (hasSurvivor) query = query.eq('owner_id', userId);
      const { data: media, error: mediaError } = await query;
      if (mediaError) return json({ error: 'read_failed' }, 503);
      for (const item of media || []) mediaPaths.add(item.storage_path);
      if (!media || media.length < 100) break;
    }
  }
  if (mediaPaths.size) {
    const paths = [...mediaPaths];
    for (let i = 0; i < paths.length; i += 100) {
      const { error: storageError } = await admin.storage.from('answer-media').remove(paths.slice(i, i + 100));
      if (storageError) return json({ error: 'storage_failed' }, 503);
    }
  }
  const { error: purgeError } = await admin.rpc('purge_account_data', { p_user: userId });
  if (purgeError) return json({ error: 'purge_failed' }, 503);
  const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
  if (deleteError) return json({ error: 'auth_delete_failed' }, 503);
  return json({ deleted: true });
});
