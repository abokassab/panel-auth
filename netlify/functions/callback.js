const PROVIDER = 'github';

const esc = (value) => JSON.stringify(String(value)).replace(/</g, '\\u003c');

const page = ({ token, error }) => {
  const state = error ? 'error' : 'success';
  const payload = error ? { provider: PROVIDER, error } : { provider: PROVIDER, token };
  const message = `authorization:${PROVIDER}:${state}:${JSON.stringify(payload)}`;
  const handshake = `authorizing:${PROVIDER}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Signing in...</title></head><body>
<script>
(() => {
  const handshake = ${esc(handshake)};
  const message = ${esc(message)};
  window.addEventListener('message', (event) => {
    if (event.data !== handshake) return;
    if (window.opener) window.opener.postMessage(message, event.origin);
  });
  if (window.opener) window.opener.postMessage(handshake, '*');
})();
</script>
</body></html>`;
};

const respond = (body) => ({
  statusCode: 200,
  headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  body,
});

exports.handler = async (event) => {
  const q = event.queryStringParameters || {};
  if (q.error) return respond(page({ error: q.error_description || q.error }));
  if (!q.code) return { statusCode: 400, body: 'Missing authorization code' };
  try {
    const res = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code: q.code,
        redirect_uri: process.env.BASE_URL + '/callback',
      }),
    });
    const data = await res.json();
    if (!data.access_token) {
      return respond(page({ error: data.error_description || data.error || 'Token request failed' }));
    }
    return respond(page({ token: data.access_token }));
  } catch (err) {
    return respond(page({ error: 'Token request failed' }));
  }
};
