/**
 * PHM Lambda Payload Types
 * Matches the expected structure from the Lambda handler's build_phm_payload function
 */

export interface PhmBuyer {
  buyer_first: string | null;
  buyer_last: string | null;
  buyer_email: string | null;
  buyer_number: string;
  buyer_phone: string | null;
  buyer_address1: string | null;
  buyer_address2: string | null;
  buyer_city: string | null;
  buyer_stateOrProvince: string | null;
  buyer_postalCode: string | null;
  buyer_country: string | null;
  buyer_tcpa: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface PhmTcpa {}

export interface PhmBaa {
  document_id: string | null;
  buyer1_name: string | null;
  buyer2_name: string | null;
  buyer1_execution_date: string | null;
  buyer2_execution_date: string | null;
  baa_execution_date: string | null;
}

export interface PhmAbad {
  document_id: string | null;
  financing_required: boolean | null;
  existing_mortgage_company: boolean | null;
  want_lower_rates: boolean | null;
  abad_origin_source: string;
  abad_execution_date: string | null;
}

export interface PhmBuyerAgreements {
  tcpa: PhmTcpa;
  baa: PhmBaa;
  contract_start_date: string | null;
  contract_end_date: string | null;
  commission_percentage: number | null;
  commission_based_upon: string | null;
  commission_fee: string | null;
  abad: PhmAbad;
}

export interface PhmPayload {
  arrive_id: string | null;
  agent_id: string | null;
  agent_first: string | null;
  agent_last: string | null;
  agent_email: string | null;
  agent_phone: string | null;
  agent_buyer_default_commission_percentage: number | null;
  buyers: PhmBuyer[];
  buyer_agreements: PhmBuyerAgreements;
}

export interface PhmPayloadSurveyData {
  hasExistingMortgageCompany: boolean | null;
  interestedInLowerPayment: boolean | null;
  willFinance: boolean | null;
  submittedAt: string;
}

/**
 * Data required to build PHM payload
 */
export interface PhmPayloadData {
  transactionId: string;
  envelopeId: string;
  agentId: string;
  agentEmail: string;
  agentFirstName: string | null;
  agentLastName: string | null;
  agentPhone: string | null;
  agentCommissionPercentage: number | null;
  agentCommissionBasedUpon: string | null;
  agentCommissionFee: string | null;
  contractStartDate: Date | null;
  contractEndDate: Date | null;
  contractSignedDate: Date | null;
  buyers: Array<{
    buyerId: string;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
    phone: string | null;
    address1: string | null;
    address2: string | null;
    city: string | null;
    state: string | null;
    postalCode: string | null;
    executionDate: string | null;
    tcpaConsentGiven: boolean;
    partyType: string;
    phmSurvey: PhmPayloadSurveyData | null;
  }>;
}

/**
 * These "final" interfaces represent the final structure sent to PHM
 */
export interface PhmFinalAgent {
  agent_id: string | null;
  agent_first: string | null;
  agent_last: string | null;
  agent_email: string | null;
  agent_phone: string | null;
}

export interface PhmFinalBuyer {
  buyer_number: string;
  buyer_first: string | null;
  buyer_last: string | null;
  buyer_email: string | null;
  buyer_phone: string | null;
  buyer_address1: string | null;
  buyer_address2: string | null;
  buyer_city: string | null;
  buyer_stateOrProvince: string | null;
  buyer_postalCode: string | null;
  buyer_country: string;
  buyer_tcpa: boolean;
}

export interface PhmFinalBuyerBaa {
  buyer_number: string;
  full_name: string | null;
  execution_date: string | Date | null;
}

export interface PhmFinalBaa {
  buyers_baa: PhmFinalBuyerBaa[];
  document_id: string;
  baa_execution_date: string | null;
  contract_start_date: string | null;
  contract_end_date: string | null;
  commission_percentage: number | null;
  commission_based_upon: string | null;
  commission_fee: string | null;
}

export interface PhmFinalAgreements {
  baa: PhmFinalBaa;
  has_existing_mortgage_company: boolean | null;
  interested_in_lower_payment: boolean | null;
  abad_execution_date: string | Date | null;
}

export interface PhmFinalPayload {
  arrive_id: string;
  agent: PhmFinalAgent;
  buyers: PhmFinalBuyer[];
  buyer_agreements: PhmFinalAgreements;
}
