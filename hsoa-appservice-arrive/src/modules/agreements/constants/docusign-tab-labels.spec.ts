import {
  AGENT_TAB_LABELS,
  BUYER_TAB_LABELS,
  COBUYER_TAB_LABELS,
  AUTO_POPULATED_LABELS,
  ALL_PREFILLED_TAB_LABELS,
} from './docusign-tab-labels';

/**
 * These tests ensure that DocuSign tab labels remain consistent.
 *
 * If these tests fail, it means someone changed the tab labels.
 * You MUST also update the DocuSign template to match, or pre-fill will break.
 *
 * To update:
 * 1. Update the constants in docusign-tab-labels.ts
 * 2. Update the expected values in this test file
 * 3. Update the DocuSign template Data Labels to match
 * 4. Update agreement.service.ts buildAgentTabs/buildBuyerTabs/buildCoBuyerTabs methods
 */
describe('DocuSign Tab Labels', () => {
  describe('AGENT_TAB_LABELS', () => {
    it('should have the expected date field labels', () => {
      expect(AGENT_TAB_LABELS.AGREEMENT_CREATED_DATE).toBe(
        'agreementCreatedDate',
      );
      expect(AGENT_TAB_LABELS.AGREEMENT_START_DATE).toBe('agreementStartDate');
      expect(AGENT_TAB_LABELS.AGREEMENT_END_DATE).toBe('agreementEndDate');
    });

    it('should have the expected commission field labels', () => {
      expect(AGENT_TAB_LABELS.BROKERAGE_COMMISSION_PERCENT).toBe(
        'brokerageCommissionPercent',
      );
      expect(AGENT_TAB_LABELS.FLAT_FEE_COMMISSION).toBe('flatFeeCommission');
      expect(AGENT_TAB_LABELS.BROKERAGE_COMMISSION_MINIMUM).toBe(
        'brokerageCommissionMinimum',
      );
    });

    it('should have the expected agent contact labels', () => {
      expect(AGENT_TAB_LABELS.AGENT_EMAIL).toBe('agentEmail');
      expect(AGENT_TAB_LABELS.AGENT_PHONE).toBe('agentPhone');
      expect(AGENT_TAB_LABELS.AGENT_LICENSE).toBe('agentLicense');
      expect(AGENT_TAB_LABELS.AGENT_STREET_ADDRESS_LINE).toBe(
        'agentStreetAddressLine',
      );
      expect(AGENT_TAB_LABELS.AGENT_CITY_STATE_ZIP_LINE).toBe(
        'agentCityStateZipLine',
      );
    });

    it('should have the expected broker labels', () => {
      expect(AGENT_TAB_LABELS.BROKERAGE_NAME).toBe('brokerageName');
      expect(AGENT_TAB_LABELS.BROKER_LICENSE).toBe('brokerLicense');
    });

    it('should have exactly 13 agent tab labels', () => {
      expect(Object.keys(AGENT_TAB_LABELS)).toHaveLength(13);
    });
  });

  describe('BUYER_TAB_LABELS', () => {
    it('should have the expected buyer field labels', () => {
      expect(BUYER_TAB_LABELS.BUYER_EMAIL).toBe('buyerEmail');
      expect(BUYER_TAB_LABELS.BUYER_PHONE).toBe('buyerPhone');
      expect(BUYER_TAB_LABELS.BUYER_STREET_ADDRESS_LINE).toBe(
        'buyerStreetAddressLine',
      );
      expect(BUYER_TAB_LABELS.BUYER_CITY_STATE_ZIP_LINE).toBe(
        'buyerCityStateZipLine',
      );
    });

    it('should have exactly 4 buyer tab labels', () => {
      expect(Object.keys(BUYER_TAB_LABELS)).toHaveLength(4);
    });
  });

  describe('COBUYER_TAB_LABELS', () => {
    it('should have the expected co-buyer field labels', () => {
      expect(COBUYER_TAB_LABELS.COBUYER_EMAIL).toBe('coBuyerEmail');
      expect(COBUYER_TAB_LABELS.COBUYER_PHONE).toBe('coBuyerPhone');
      expect(COBUYER_TAB_LABELS.COBUYER_STREET_ADDRESS_LINE).toBe(
        'coBuyerStreetAddressLine',
      );
      expect(COBUYER_TAB_LABELS.COBUYER_CITY_STATE_ZIP_LINE).toBe(
        'coBuyerCityStateZipLine',
      );
    });

    it('should have exactly 4 co-buyer tab labels', () => {
      expect(Object.keys(COBUYER_TAB_LABELS)).toHaveLength(4);
    });
  });

  describe('AUTO_POPULATED_LABELS', () => {
    it('should have the expected auto-populated field labels', () => {
      // Name fields
      expect(AUTO_POPULATED_LABELS.BUYER_FULL_NAME).toBe('buyerFullName');
      expect(AUTO_POPULATED_LABELS.COBUYER_FULL_NAME).toBe('coBuyerFullName');
      expect(AUTO_POPULATED_LABELS.AGENT_FULL_NAME).toBe('agentFullName');

      // Signature fields
      expect(AUTO_POPULATED_LABELS.BUYER_SIGNATURE).toBe('buyerSignature');
      expect(AUTO_POPULATED_LABELS.COBUYER_SIGNATURE).toBe('coBuyerSignature');

      // Date signed fields
      expect(AUTO_POPULATED_LABELS.BUYER_DATE_SIGNED).toBe('buyerDateSigned');
      expect(AUTO_POPULATED_LABELS.COBUYER_DATE_SIGNED).toBe(
        'coBuyerDateSigned',
      );
    });

    it('should have exactly 7 auto-populated labels', () => {
      expect(Object.keys(AUTO_POPULATED_LABELS)).toHaveLength(7);
    });
  });

  describe('ALL_PREFILLED_TAB_LABELS', () => {
    it('should contain all agent, buyer, and co-buyer labels', () => {
      // Agent labels
      expect(ALL_PREFILLED_TAB_LABELS).toContain('agreementCreatedDate');
      expect(ALL_PREFILLED_TAB_LABELS).toContain('agreementStartDate');
      expect(ALL_PREFILLED_TAB_LABELS).toContain('agreementEndDate');
      expect(ALL_PREFILLED_TAB_LABELS).toContain('brokerageCommissionPercent');
      expect(ALL_PREFILLED_TAB_LABELS).toContain('agentEmail');
      expect(ALL_PREFILLED_TAB_LABELS).toContain('agentPhone');

      // Buyer labels
      expect(ALL_PREFILLED_TAB_LABELS).toContain('buyerEmail');
      expect(ALL_PREFILLED_TAB_LABELS).toContain('buyerPhone');
      expect(ALL_PREFILLED_TAB_LABELS).toContain('buyerStreetAddressLine');
      expect(ALL_PREFILLED_TAB_LABELS).toContain('buyerCityStateZipLine');

      // Co-buyer labels
      expect(ALL_PREFILLED_TAB_LABELS).toContain('coBuyerEmail');
      expect(ALL_PREFILLED_TAB_LABELS).toContain('coBuyerPhone');
      expect(ALL_PREFILLED_TAB_LABELS).toContain('coBuyerStreetAddressLine');
      expect(ALL_PREFILLED_TAB_LABELS).toContain('coBuyerCityStateZipLine');
    });

    it('should have exactly 21 prefilled tab labels', () => {
      expect(ALL_PREFILLED_TAB_LABELS).toHaveLength(21);
    });
  });

  describe('Label naming conventions', () => {
    it('all labels should be camelCase', () => {
      const allLabels = [
        ...Object.values(AGENT_TAB_LABELS),
        ...Object.values(BUYER_TAB_LABELS),
        ...Object.values(COBUYER_TAB_LABELS),
        ...Object.values(AUTO_POPULATED_LABELS),
      ];

      const camelCaseRegex = /^[a-z][a-zA-Z0-9]*$/;
      allLabels.forEach((label) => {
        expect(label).toMatch(camelCaseRegex);
      });
    });

    it('buyer labels should start with "buyer"', () => {
      Object.values(BUYER_TAB_LABELS).forEach((label) => {
        expect(label.startsWith('buyer')).toBe(true);
      });
    });

    it('co-buyer labels should start with "coBuyer"', () => {
      Object.values(COBUYER_TAB_LABELS).forEach((label) => {
        expect(label.startsWith('coBuyer')).toBe(true);
      });
    });
  });
});
