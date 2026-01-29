#!/usr/bin/env node
/**
 * DocuSign Webhook Simulator for Local Development
 *
 * Usage:
 *   node scripts/trigger-docusign-webhook.js <envelopeId>
 *   pnpm webhook:trigger <envelopeId>
 *
 * This script:
 * 1. Reads the template payload from envelope.json
 * 2. Replaces variables with real data from your local DB or args
 * 3. POSTs to your local webhook endpoint
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// Configuration
const WEBHOOK_URL = process.env.WEBHOOK_URL || 'http://localhost:3000/webhook/docusign';
const TEMPLATE_PATH = path.join(__dirname, '../envelope.json');

// Parse command line args
const args = process.argv.slice(2);
const envelopeId = args[0];
const status = args[1] || 'completed'; // 'completed', 'sent', 'delivered'

if (!envelopeId) {
  console.error('❌ Error: envelopeId is required');
  console.log('Usage: node trigger-docusign-webhook.js <envelopeId> [status]');
  console.log('Example: node trigger-docusign-webhook.js abc-123-def completed');
  process.exit(1);
}

async function triggerWebhook() {
  try {
    // Read template
    const template = JSON.parse(fs.readFileSync(TEMPLATE_PATH, 'utf8'));

    // Replace variables
    const payload = {
      ...template,
      envelopeId: envelopeId,
      status: status,
      documentsUri: `/envelopes/${envelopeId}/documents`,
      recipientsUri: `/envelopes/${envelopeId}/recipients`,
      attachmentsUri: `/envelopes/${envelopeId}/attachments`,
      envelopeUri: `/envelopes/${envelopeId}`,
      customFieldsUri: `/envelopes/${envelopeId}/custom_fields`,
      notificationUri: `/envelopes/${envelopeId}/notification`,
      documentsCombinedUri: `/envelopes/${envelopeId}/documents/combined`,
      certificateUri: `/envelopes/${envelopeId}/documents/certificate`,
      templatesUri: `/envelopes/${envelopeId}/templates`,
      statusChangedDateTime: new Date().toISOString(),
      lastModifiedDateTime: new Date().toISOString(),
    };

    // Update all signers to 'completed' if status is 'completed'
    if (status === 'completed' && payload.recipients?.signers) {
      payload.recipients.signers = payload.recipients.signers.map(signer => ({
        ...signer,
        status: 'completed',
        signedDateTime: new Date().toISOString(),
        completedCount: '1'
      }));
    }

    console.log('🚀 Triggering DocuSign webhook...');
    console.log(`   Envelope ID: ${envelopeId}`);
    console.log(`   Status: ${status}`);
    console.log(`   Target: ${WEBHOOK_URL}`);
    console.log('');

    // Parse URL
    const url = new URL(WEBHOOK_URL);
    const isHttps = url.protocol === 'https:';
    const client = isHttps ? https : http;

    // Make request
    const postData = JSON.stringify(payload);

    const options = {
      hostname: url.hostname,
      port: url.port || (isHttps ? 443 : 80),
      path: url.pathname + url.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
        'X-DocuSign-Signature-1': 'local-dev-signature',
        'User-Agent': 'DocuSign-Webhook-Simulator/1.0',
      }
    };

    const req = client.request(options, (res) => {
      let responseData = '';

      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        console.log(`✅ Response Status: ${res.statusCode}`);
        console.log(`   Headers:`, res.headers);

        if (responseData) {
          console.log(`   Body:`, responseData);
        }

        if (res.statusCode >= 200 && res.statusCode < 300) {
          console.log('\n✨ Webhook triggered successfully!');
        } else {
          console.log('\n⚠️  Webhook returned non-success status');
        }
      });
    });

    req.on('error', (error) => {
      console.error('❌ Error triggering webhook:', error.message);
      process.exit(1);
    });

    // Send payload
    req.write(postData);
    req.end();

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

triggerWebhook();
