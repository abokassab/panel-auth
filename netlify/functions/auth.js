const BASE = process.env.BASE_URL;

exports.handler = async (event) => {
  const q = event.queryStringParameters || {};
  const provider = String(q.provider || 'github').toLowerCase();
  if (provider !== 'github') {
    return { statusCode: 400, body: 'Unsupported provider' };
  }
  const scope = q.scope || 'repo,user';
  const siteId = q.site_id || '';
  const state = Buffer.from(JSON.stringify({ siteId, scope })).toString('base64url');
  const authorize = new URL('https://github.com/login/oauth/authorize');
  authorize.searchParams.set('client_id', process.env.GITHUB_CLIENT_ID || '');
  authorize.searchParams.set('redirect_uri', BASE + '/callback');
  authorize.searchParams.set('scope', scope);
  authorize.searchParams.set('state', state);
  return {
    statusCode: 302,
    headers: { Location: authorize.toString(), 'Cache-Control': 'no-store' },
    body: '',
  };
};
