/**
 * DocuSign Template Field Labels
 *
 * These constants define the expected Data Labels in the DocuSign template.
 * They must match exactly with the Data Label configured in DocuSign template editor.
 *
 * Template: Exclusive Buyer Agency Agreement
 * Template ID (env): DOCUSIGN_BAA_TEMPLATE_ID
 *
 * IMPORTANT: These are organized by data domain (Agent, Buyer, CoBuyer), NOT by
 * which role they're assigned to in the template. All fields are currently assigned
 * to the Agent role so they're visible when the Agent signs first.
 *
 * IMPORTANT: If you change these values, you MUST also update the DocuSign template
 * to use the matching Data Labels, or pre-fill will silently fail.
 */

/**
 * Possible missing elements
 *
 * - agentAddress
 *
 */

/**
 * Field labels for agent-specific data (brokerage, agent info, dates, commission)
 */
export const AgentFieldLabels = {
  // Date fields
  agreementCreatedDate: 'agreementCreatedDate',
  agreementStartDate: 'agreementStartDate',
  agreementEndDate: 'agreementEndDate',

  // Commission fields (Number tabs)
  brokerageCommissionPercent: 'brokerageCommissionPercent',
  flatFeeCommission: 'flatFeeCommission',
  otherAmount: 'otherAmount', // TODO check with doc Eric gets from legal

  // Agent contact info
  agentFullName: 'agentFullName',
  agentEmail: 'agentEmail',
  agentPhone: 'agentPhone',
  agentLicense: 'agentLicense', // TODO: missing - Justin needs to get us this data (also means we need agents)
  agentStreetAddressLine: 'agentStreetAddressLine',
  agentCityStateZipLine: 'agentCityStateZipLine',

  // Broker info
  brokerageName: 'brokerageName', // Company tab TODO - coming from Justin (maybe)?
  brokerLicense: 'brokerLicense', // TODO: missing - coming from justin (part of company)
} as const;

/**
 * Field labels for buyer data (contact info, address)
 */
export const BuyerFieldLabels = {
  buyerFullName: 'buyerFullName',
  buyerEmail: 'buyerEmail',
  buyerPhone: 'buyerPhone',
  buyerStreetAddressLine: 'buyerStreetAddressLine',
  buyerCityStateZipLine: 'buyerCityStateZipLine',
} as const;

/**
 * Field labels for co-buyer data (contact info, address)
 * Programmatically generates labels for up to 4 co-buyers
 */
const coBuyerFields = [
  'FullName',
  'Email',
  'Phone',
  'StreetAddressLine',
  'CityStateZipLine',
] as const;
const coBuyerIndices = [1, 2, 3, 4] as const;

export const CoBuyerFieldLabels = Object.fromEntries(
  coBuyerIndices.flatMap((index) =>
    coBuyerFields.map((field) => {
      const key = `coBuyer${index}${field}`;
      return [key, key];
    }),
  ),
) as {
  [K in `coBuyer${(typeof coBuyerIndices)[number]}${(typeof coBuyerFields)[number]}`]: K;
};

/**
 * Field labels that are auto-populated by DocuSign (no API pre-fill needed)
 *
 * These fields use special DocuSign field types:
 * - Signature: Signer clicks to sign
 * - Date Signed: Auto-fills when signer signs
 *
 * Programmatically generates signature and date signed fields for up to 4 co-buyers
 */
const coBuyerAutoFields = ['Signature', 'DateSigned'] as const;

export const AutoPopulatedFieldLabels = {
  // Buyer fields (single buyer)
  buyerSignature: 'buyerSignature',
  buyerDateSigned: 'buyerDateSigned',

  // Co-buyer fields (generated for 1-4)
  ...Object.fromEntries(
    coBuyerIndices.flatMap((index) =>
      coBuyerAutoFields.map((field) => {
        const key = `coBuyer${index}${field}`;
        return [key, key];
      }),
    ),
  ),
} as {
  buyerSignature: 'buyerSignature';
  buyerDateSigned: 'buyerDateSigned';
} & {
  [K in `coBuyer${(typeof coBuyerIndices)[number]}${(typeof coBuyerAutoFields)[number]}`]: K;
};

export type AgentFieldLabel =
  (typeof AgentFieldLabels)[keyof typeof AgentFieldLabels];
export type BuyerFieldLabel =
  (typeof BuyerFieldLabels)[keyof typeof BuyerFieldLabels];
export type CoBuyerFieldLabel =
  (typeof CoBuyerFieldLabels)[keyof typeof CoBuyerFieldLabels];
export type AutoPopulatedFieldLabel =
  (typeof AutoPopulatedFieldLabels)[keyof typeof AutoPopulatedFieldLabels];
