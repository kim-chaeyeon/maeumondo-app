// Kakao's REST client secret stays in Supabase Edge Function secrets.
const projectUrl = Deno.env.get('SUPABASE_URL')!;
const callback = projectUrl + '/functions/v1/kakao-oidc';
const webRedirect = 'http://localhost:8081/auth/callback';
const siteRedirect = 'https://maeumondo-family-invite.smartoffer256.chatgpt.site/?auth=callback';
const nativeRedirect = 'maeumondo://auth/callback';

Deno.serve(async request => {
  const incoming = new URL(request.url);
  const state = incoming.searchParams.get('state') || '';
  const destination = state.startsWith('web.') ? webRedirect : state.startsWith('site.') ? siteRedirect : state.startsWith('native.') ? nativeRedirect : null;
  if (!destination || !/^(web|site|native)\.[a-f0-9]{48}$/.test(state)) return new Response('Invalid state', { status: 400 });

  const target = new URL(destination);
  const output = new URLSearchParams({ state });
  const code = incoming.searchParams.get('code');
  if (!code) output.set('error', incoming.searchParams.get('error') || 'missing_code');
  else {
    const clientId = Deno.env.get('KAKAO_REST_API_KEY');
    const secret = Deno.env.get('KAKAO_CLIENT_SECRET');
    if (!clientId || !secret) return new Response('Kakao login is not configured', { status: 503 });
    const response = await fetch('https://kauth.kakao.com/oauth/token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
      body: new URLSearchParams({ grant_type: 'authorization_code', client_id: clientId,
        client_secret: secret, redirect_uri: callback, code }),
    });
    const result = await response.json();
    if (response.ok && typeof result.id_token === 'string') output.set('id_token', result.id_token);
    else output.set('error', 'token_exchange_failed');
  }
  target.hash = output.toString();
  return new Response(null, { status: 302, headers: { Location: target.toString(), 'Cache-Control': 'no-store' } });
});
