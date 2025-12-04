const userPoolId = process.env.COGNITO_USER_POOL_ID || 'us-east-1_My3Bhs1Oa';
const clientId =
  process.env.COGNITO_CLIENT_ID ||
  process.env.COGNITO_APP_CLIENT_ID ||
  '5kqcsouepncgsp05gihsdscosi';
const region = process.env.COGNITO_REGION || 'us-east-1';

// Service URLs - can be overridden via environment variables for Kubernetes
// In K8s, use: http://<service-name>.<namespace>.svc.cluster.local:<port>
export default {
  services: {
    arrive: {
      url: process.env.ARRIVE_SERVICE_URL || 'http://localhost:3000',
      port: parseInt(process.env.ARRIVE_SERVICE_PORT || '3000', 10),
    },
    auth: {
      url: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
      port: parseInt(process.env.AUTH_SERVICE_PORT || '3001', 10),
    },
    brokerage: {
      url: process.env.BROKERAGE_SERVICE_URL || 'http://localhost:3002',
      port: parseInt(process.env.BROKERAGE_SERVICE_PORT || '3002', 10),
    },
    consumer: {
      url: process.env.CONSUMER_SERVICE_URL || 'http://localhost:3003',
      port: parseInt(process.env.CONSUMER_SERVICE_PORT || '3003', 10),
    },
    messaging: {
      url: process.env.MESSAGING_SERVICE_URL || 'http://localhost:3004',
      port: parseInt(process.env.MESSAGING_SERVICE_PORT || '3004', 10),
    },
    documents: {
      url: process.env.DOCUMENTS_SERVICE_URL || 'http://localhost:3005',
      port: parseInt(process.env.DOCUMENTS_SERVICE_PORT || '3005', 10),
    },
  },
  cognito: {
    userPoolId,
    clientId,
    region,
    authority: `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`,
  },
};
