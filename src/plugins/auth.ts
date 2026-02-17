import fp from 'fastify-plugin';

export default fp(async (app) => {
  const issuer = process.env.ISSUER || 'http://localhost:8080';

  // Discovery is live; /authorize & /token are placeholders to be implemented with oidc-provider.
  app.get('/.well-known/openid-configuration', async () => ({
    issuer,
    authorization_endpoint: issuer + '/authorize',
    token_endpoint: issuer + '/token',
    jwks_uri: issuer + '/jwks.json',
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none']
  }));

  app.get('/jwks.json', async () => ({ keys: [] }));

  app.get('/authorize', async () => {
    throw {
      statusCode: 501,
      type: 'https://errors.local/oauth/not-implemented',
      title: 'Authorize not implemented',
      detail: 'Wire oidc-provider to implement /authorize and /token.',
      ai_action: { action: 'reauthorize_client', open_url: issuer + '/authorize' }
    };
  });

  app.post('/token', async () => {
    throw {
      statusCode: 501,
      type: 'https://errors.local/oauth/not-implemented',
      title: 'Token not implemented',
      detail: 'Wire oidc-provider to implement /authorize and /token.'
    };
  });

  app.post('/introspect', async () => ({ active: false }));
  app.post('/revocation', async () => ({ status: 'ok' }));
});
