/**
 * DocuSign Template Tab Labels
 *
 * These constants define the expected Data Labels in the DocuSign template.
 * They must match exactly with the Data Label configured in DocuSign template editor.
 *
 * Template: Exclusive Buyer Agency Agreement
 * Template ID (env): DOCUSIGN_BAA_TEMPLATE_ID
 *
 * IMPORTANT: If you change these values, you MUST also update the DocuSign template
 * to use the matching Data Labels, or pre-fill will silently fail.
 */

/**
 * Tab labels for fields assigned to the Agent role
 */
export const AGENT_TAB_LABELS = {
  // Date fields
  AGREEMENT_CREATED_DATE: 'agreementCreatedDate',
  AGREEMENT_START_DATE: 'agreementStartDate',
  AGREEMENT_END_DATE: 'agreementEndDate',

  // Commission fields (Number tabs)
  BROKERAGE_COMMISSION_PERCENT: 'brokerageCommissionPercent',
  FLAT_FEE_COMMISSION: 'flatFeeCommission',
  BROKERAGE_COMMISSION_MINIMUM: 'brokerageCommissionMinimum',

  // Agent contact info
  AGENT_EMAIL: 'agentEmail',
  AGENT_PHONE: 'agentPhone',
  AGENT_LICENSE: 'agentLicense',
  AGENT_STREET_ADDRESS_LINE: 'agentStreetAddressLine',
  AGENT_CITY_STATE_ZIP_LINE: 'agentCityStateZipLine',

  // Broker info
  BROKERAGE_NAME: 'brokerageName', // Company tab
  BROKER_LICENSE: 'brokerLicense',
} as const;

/**
 * Tab labels for fields assigned to the Buyer 1 role
 */
export const BUYER_TAB_LABELS = {
  BUYER_EMAIL: 'buyerEmail',
  BUYER_PHONE: 'buyerPhone',
  BUYER_STREET_ADDRESS_LINE: 'buyerStreetAddressLine',
  BUYER_CITY_STATE_ZIP_LINE: 'buyerCityStateZipLine',
} as const;

/**
 * Tab labels for fields assigned to the Buyer 2 (Co-Buyer) role
 */
export const COBUYER_TAB_LABELS = {
  COBUYER_EMAIL: 'coBuyerEmail',
  COBUYER_PHONE: 'coBuyerPhone',
  COBUYER_STREET_ADDRESS_LINE: 'coBuyerStreetAddressLine',
  COBUYER_CITY_STATE_ZIP_LINE: 'coBuyerCityStateZipLine',
} as const;

/**
 * Tab labels that are auto-populated by DocuSign (no API pre-fill needed)
 *
 * These fields use special DocuSign field types:
 * - Name/Full Name: Auto-fills from templateRole.name
 * - Signature: Signer clicks to sign
 * - Date Signed: Auto-fills when signer signs
 * - Company: Can be auto-filled or pre-filled via companyTabs
 */
export const AUTO_POPULATED_LABELS = {
  // Name fields (auto-filled from templateRole.name)
  BUYER_FULL_NAME: 'buyerFullName',
  COBUYER_FULL_NAME: 'coBuyerFullName',
  AGENT_FULL_NAME: 'agentFullName',

  // Signature fields (handled by DocuSign)
  BUYER_SIGNATURE: 'buyerSignature',
  COBUYER_SIGNATURE: 'coBuyerSignature',

  // Date Signed fields (auto-filled when signed)
  BUYER_DATE_SIGNED: 'buyerDateSigned',
  COBUYER_DATE_SIGNED: 'coBuyerDateSigned',
} as const;

/**
 * All tab labels that we pre-fill via API
 */
export const ALL_PREFILLED_TAB_LABELS = [
  // Agent tabs
  AGENT_TAB_LABELS.AGREEMENT_CREATED_DATE,
  AGENT_TAB_LABELS.AGREEMENT_START_DATE,
  AGENT_TAB_LABELS.AGREEMENT_END_DATE,
  AGENT_TAB_LABELS.BROKERAGE_COMMISSION_PERCENT,
  AGENT_TAB_LABELS.FLAT_FEE_COMMISSION,
  AGENT_TAB_LABELS.BROKERAGE_COMMISSION_MINIMUM,
  AGENT_TAB_LABELS.AGENT_EMAIL,
  AGENT_TAB_LABELS.AGENT_PHONE,
  AGENT_TAB_LABELS.AGENT_LICENSE,
  AGENT_TAB_LABELS.AGENT_STREET_ADDRESS_LINE,
  AGENT_TAB_LABELS.AGENT_CITY_STATE_ZIP_LINE,
  AGENT_TAB_LABELS.BROKERAGE_NAME,
  AGENT_TAB_LABELS.BROKER_LICENSE,

  // Buyer tabs
  BUYER_TAB_LABELS.BUYER_EMAIL,
  BUYER_TAB_LABELS.BUYER_PHONE,
  BUYER_TAB_LABELS.BUYER_STREET_ADDRESS_LINE,
  BUYER_TAB_LABELS.BUYER_CITY_STATE_ZIP_LINE,

  // Co-Buyer tabs
  COBUYER_TAB_LABELS.COBUYER_EMAIL,
  COBUYER_TAB_LABELS.COBUYER_PHONE,
  COBUYER_TAB_LABELS.COBUYER_STREET_ADDRESS_LINE,
  COBUYER_TAB_LABELS.COBUYER_CITY_STATE_ZIP_LINE,
] as const;

export type AgentTabLabel =
  (typeof AGENT_TAB_LABELS)[keyof typeof AGENT_TAB_LABELS];
export type BuyerTabLabel =
  (typeof BUYER_TAB_LABELS)[keyof typeof BUYER_TAB_LABELS];
export type CoBuyerTabLabel =
  (typeof COBUYER_TAB_LABELS)[keyof typeof COBUYER_TAB_LABELS];
