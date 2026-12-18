Deno.serve((req) => {
  const code = new URL(req.url).searchParams.get('code')?.toUpperCase() ?? '';
  if (!/^[A-F0-9]{12}$/.test(code)) {
    return new Response('Invalid invite code', { status: 400 });
  }
  return Response.redirect(`https://maeumondo-family-invite.smartoffer256.chatgpt.site/?code=${code}`, 302);
});
