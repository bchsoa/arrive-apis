import { registerAs } from '@nestjs/config';

export default registerAs('esign', () => {
  const baaTemplateId = process.env.DOCUSIGN_BAA_TEMPLATE_ID;
  if (!baaTemplateId) {
    throw new Error('DOCUSIGN_BAA_TEMPLATE_ID is required');
  }

  return {
    provider: process.env.ESIGN_PROVIDER,
    webhookSecret: process.env.ESIGN_WEBHOOK_SECRET,

    docusign: {
      integrationKey: process.env.DOCUSIGN_INTEGRATION_KEY,
      userId: process.env.DOCUSIGN_USER_ID,
      authServer: process.env.DOCUSIGN_AUTH_SERVER,
      apiHost: process.env.DOCUSIGN_API_HOST,
      apiVersion: process.env.DOCUSIGN_API_VERSION || 'v2/',
      scopes: process.env.DOCUSIGN_SCOPES?.split(' ') || [
        'signature',
        'impersonation',
      ],
      redirectUri: process.env.DOCUSIGN_REDIRECT_URI || 'http://localhost:3000',
      privateKeyBase64: process.env.DOCUSIGN_PRIVATE_KEY_BASE64,
      baaTemplateId,
    },

    // Future providers can be added here
    // hellosign: {....},
  };
});
