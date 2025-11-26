const userPoolId = process.env.COGNITO_USER_POOL_ID || 'us-east-1_My3Bhs1Oa';
const clientId =
  process.env.COGNITO_CLIENT_ID ||
  process.env.COGNITO_APP_CLIENT_ID ||
  '5kqcsouepncgsp05gihsdscosi';
const region = process.env.COGNITO_REGION || 'us-east-1';

export default {
  services: {
    arrive: { url: 'http://localhost:3000', port: 3000 },
    auth: { url: 'http://localhost:3001', port: 3001 },
    brokerage: { url: 'http://localhost:3002', port: 3002 },
    consumer: { url: 'http://localhost:3003', port: 3003 },
    messaging: { url: 'http://localhost:3004', port: 3004 },
    documents: { url: 'http://localhost:3005', port: 3005 },
  },
  cognito: {
    userPoolId,
    clientId,
    region,
    authority: `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`,
  },
};
