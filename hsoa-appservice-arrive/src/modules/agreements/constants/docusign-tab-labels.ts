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
  brokerageCommissionMinimum: 'brokerageCommissionMinimum', // TODO check with doc Eric gets from legal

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
 */
export const CoBuyerFieldLabels = {
  coBuyerFullName: 'coBuyerFullName',
  coBuyerEmail: 'coBuyerEmail',
  coBuyerPhone: 'coBuyerPhone',
  coBuyerStreetAddressLine: 'coBuyerStreetAddressLine',
  coBuyerCityStateZipLine: 'coBuyerCityStateZipLine',
} as const;

/**
 * Field labels that are auto-populated by DocuSign (no API pre-fill needed)
 *
 * These fields use special DocuSign field types:
 * - Signature: Signer clicks to sign
 * - Date Signed: Auto-fills when signer signs
 */
export const AutoPopulatedFieldLabels = {
  // Signature fields (handled by DocuSign)
  buyerSignature: 'buyerSignature',
  coBuyerSignature: 'coBuyerSignature',

  // Date Signed fields (auto-filled when signed)
  buyerDateSigned: 'buyerDateSigned',
  coBuyerDateSigned: 'coBuyerDateSigned',
} as const;

export type AgentFieldLabel =
  (typeof AgentFieldLabels)[keyof typeof AgentFieldLabels];
export type BuyerFieldLabel =
  (typeof BuyerFieldLabels)[keyof typeof BuyerFieldLabels];
export type CoBuyerFieldLabel =
  (typeof CoBuyerFieldLabels)[keyof typeof CoBuyerFieldLabels];
export type AutoPopulatedFieldLabel =
  (typeof AutoPopulatedFieldLabels)[keyof typeof AutoPopulatedFieldLabels];
