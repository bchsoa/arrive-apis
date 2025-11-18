#!/usr/bin/env ts-node

/**
 * Generate Hash Script
 *
 * Creates a hash from buyerId and transactionId for use in API endpoints.
 *
 * Usage:
 *   npm run hash <buyerId> <transactionId>
 *   OR
 *   ts-node scripts/generate-hash.ts <buyerId> <transactionId>
 *
 * Example:
 *   npm run hash 927c23d5-f6ea-4e99-b116-9352b93aeb24 5b3f4a01-2a9f-4635-9ac6-f79c62b68b93
 */

import 'tsconfig-paths/register';
import {
  hash,
  hashCompact,
  formatBuyerAndTransaction,
} from '@hsoa/hsoa-library-commons';

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  red: '\x1b[31m',
};

function printUsage() {
  console.log(`
${colors.bright}Usage:${colors.reset}
  npm run hash <buyerId> <transactionId>

${colors.bright}Example:${colors.reset}
  npm run hash 927c23d5-f6ea-4e99-b116-9352b93aeb24 5b3f4a01-2a9f-4635-9ac6-f79c62b68b93

${colors.bright}Arguments:${colors.reset}
  buyerId         UUID of the buyer
  transactionId   UUID of the transaction
`);
}

function validateUUID(uuid: string, name: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(uuid)) {
    console.error(`${colors.red}Error: ${name} is not a valid UUID${colors.reset}`);
    console.error(`  Provided: ${uuid}`);
    return false;
  }
  return true;
}

function main() {
  const args = process.argv.slice(2);

  if (args.length !== 2) {
    console.error(`${colors.red}Error: Expected 2 arguments, got ${args.length}${colors.reset}\n`);
    printUsage();
    process.exit(1);
  }

  const [buyerId, transactionId] = args;

  // Validate UUIDs
  if (!validateUUID(buyerId, 'buyerId') || !validateUUID(transactionId, 'transactionId')) {
    process.exit(1);
  }

  console.log(`\n${colors.bright}=== Hash Generator ===${colors.reset}\n`);

  // Display inputs
  console.log(`${colors.cyan}Inputs:${colors.reset}`);
  console.log(`  Buyer ID:       ${colors.yellow}${buyerId}${colors.reset}`);
  console.log(`  Transaction ID: ${colors.yellow}${transactionId}${colors.reset}`);
  console.log('');

  // Generate formatted string
  const formatted = formatBuyerAndTransaction(buyerId, transactionId);
  console.log(`${colors.cyan}Formatted String:${colors.reset}`);
  console.log(`  ${formatted}`);
  console.log('');

  // Generate regular hash
  const regularHash = hash(formatted);
  console.log(`${colors.cyan}Regular Hash:${colors.reset}`);
  console.log(`  ${colors.green}${regularHash}${colors.reset}`);
  console.log(`  Length: ${regularHash.length} characters`);
  console.log('');

  // Generate compact hash
  const compactHash = hashCompact({ buyerId, transactionId });
  console.log(`${colors.cyan}Compact Hash:${colors.reset}`);
  console.log(`  ${colors.green}${compactHash}${colors.reset}`);
  console.log(`  Length: ${compactHash.length} characters`);
  console.log('');

  // Show URL examples
  console.log(`${colors.cyan}URL Examples:${colors.reset}`);
  console.log(`  Regular: ${colors.yellow}https://api.example.com/agreements/${regularHash}${colors.reset}`);
  console.log(`  Compact: ${colors.yellow}https://api.example.com/agreements/${compactHash}${colors.reset}`);
  console.log('');

  // Recommendation
  console.log(`${colors.bright}Recommendation:${colors.reset} Use the ${colors.green}compact hash${colors.reset} for shorter URLs (saves ~${regularHash.length - compactHash.length} characters)`);
  console.log('');
}

// Run the script
try {
  main();
} catch (error) {
  console.error(`${colors.red}Error:${colors.reset}`, error instanceof Error ? error.message : String(error));
  process.exit(1);
}
