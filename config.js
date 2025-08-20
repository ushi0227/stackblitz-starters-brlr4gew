const defaultAuthConfig = {
  cacheLocation: 'localstorage',
  authorizationParams: {
    scope: 'openid profile email authRocks',
  },
};

const config = {
  auth: {
    ...defaultAuthConfig,
    domain: 'lac-ushida-cic.cic-demo-platform.auth0app.com',
    clientId: 'ZVxEyVQoUqFjJKrwFGOtJwMF6ozzGdMM',
    // UNCOMMENT the following line to test the private API
    audience: ['api://authroks/'],
  },
  app: {
    enableSilentAuth: false,
    port: 3000,
  },
  server: {
    permissions: 'authRocks',
  },
};

export default config;
