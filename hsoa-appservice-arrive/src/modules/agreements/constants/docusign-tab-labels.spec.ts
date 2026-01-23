import {
  AgentFieldLabels,
  BuyerFieldLabels,
  CoBuyerFieldLabels,
  AutoPopulatedFieldLabels,
} from './docusign-tab-labels';

/**
 * These tests ensure that DocuSign field labels remain consistent.
 *
 * If these tests fail, it means someone changed the field labels.
 * You MUST also update the DocuSign template to match, or pre-fill will break.
 *
 * To update:
 * 1. Update the constants in docusign-tab-labels.ts
 * 2. Update the expected values in this test file
 * 3. Update the DocuSign template Data Labels to match
 * 4. Update agreement.service.ts buildAgentTabs/buildBuyerTabs/buildCoBuyerTabs methods
 */
describe('DocuSign Field Labels', () => {
  describe('AgentFieldLabels', () => {
    it('should have the expected date field labels', () => {
      expect(AgentFieldLabels.agreementCreatedDate).toBe(
        'agreementCreatedDate',
      );
      expect(AgentFieldLabels.agreementStartDate).toBe('agreementStartDate');
      expect(AgentFieldLabels.agreementEndDate).toBe('agreementEndDate');
    });

    it('should have the expected commission field labels', () => {
      expect(AgentFieldLabels.brokerageCommissionPercent).toBe(
        'brokerageCommissionPercent',
      );
      expect(AgentFieldLabels.flatFeeCommission).toBe('flatFeeCommission');
      expect(AgentFieldLabels.brokerageCommissionMinimum).toBe(
        'brokerageCommissionMinimum',
      );
    });

    it('should have the expected agent contact labels', () => {
      expect(AgentFieldLabels.agentFullName).toBe('agentFullName');
      expect(AgentFieldLabels.agentEmail).toBe('agentEmail');
      expect(AgentFieldLabels.agentPhone).toBe('agentPhone');
      expect(AgentFieldLabels.agentLicense).toBe('agentLicense');
      expect(AgentFieldLabels.agentStreetAddressLine).toBe(
        'agentStreetAddressLine',
      );
      expect(AgentFieldLabels.agentCityStateZipLine).toBe(
        'agentCityStateZipLine',
      );
    });

    it('should have the expected broker labels', () => {
      expect(AgentFieldLabels.brokerageName).toBe('brokerageName');
      expect(AgentFieldLabels.brokerLicense).toBe('brokerLicense');
    });

    it('should have exactly 14 agent field labels', () => {
      expect(Object.keys(AgentFieldLabels)).toHaveLength(14);
    });
  });

  describe('BuyerFieldLabels', () => {
    it('should have the expected buyer field labels', () => {
      expect(BuyerFieldLabels.buyerFullName).toBe('buyerFullName');
      expect(BuyerFieldLabels.buyerEmail).toBe('buyerEmail');
      expect(BuyerFieldLabels.buyerPhone).toBe('buyerPhone');
      expect(BuyerFieldLabels.buyerStreetAddressLine).toBe(
        'buyerStreetAddressLine',
      );
      expect(BuyerFieldLabels.buyerCityStateZipLine).toBe(
        'buyerCityStateZipLine',
      );
    });

    it('should have exactly 5 buyer field labels', () => {
      expect(Object.keys(BuyerFieldLabels)).toHaveLength(5);
    });
  });

  describe('CoBuyerFieldLabels', () => {
    it('should have the expected co-buyer field labels', () => {
      expect(CoBuyerFieldLabels.coBuyerFullName).toBe('coBuyerFullName');
      expect(CoBuyerFieldLabels.coBuyerEmail).toBe('coBuyerEmail');
      expect(CoBuyerFieldLabels.coBuyerPhone).toBe('coBuyerPhone');
      expect(CoBuyerFieldLabels.coBuyerStreetAddressLine).toBe(
        'coBuyerStreetAddressLine',
      );
      expect(CoBuyerFieldLabels.coBuyerCityStateZipLine).toBe(
        'coBuyerCityStateZipLine',
      );
    });

    it('should have exactly 5 co-buyer field labels', () => {
      expect(Object.keys(CoBuyerFieldLabels)).toHaveLength(5);
    });
  });

  describe('AutoPopulatedFieldLabels', () => {
    it('should have the expected auto-populated field labels', () => {
      // Signature fields
      expect(AutoPopulatedFieldLabels.buyerSignature).toBe('buyerSignature');
      expect(AutoPopulatedFieldLabels.coBuyerSignature).toBe(
        'coBuyerSignature',
      );

      // Date signed fields
      expect(AutoPopulatedFieldLabels.buyerDateSigned).toBe('buyerDateSigned');
      expect(AutoPopulatedFieldLabels.coBuyerDateSigned).toBe(
        'coBuyerDateSigned',
      );
    });

    it('should have exactly 4 auto-populated field labels', () => {
      expect(Object.keys(AutoPopulatedFieldLabels)).toHaveLength(4);
    });
  });

  describe('Label naming conventions', () => {
    it('all labels should be camelCase', () => {
      const allLabels = [
        ...Object.values(AgentFieldLabels),
        ...Object.values(BuyerFieldLabels),
        ...Object.values(CoBuyerFieldLabels),
        ...Object.values(AutoPopulatedFieldLabels),
      ];

      const camelCaseRegex = /^[a-z][a-zA-Z0-9]*$/;
      allLabels.forEach((label) => {
        expect(label).toMatch(camelCaseRegex);
      });
    });

    it('buyer labels should start with "buyer"', () => {
      Object.values(BuyerFieldLabels).forEach((label) => {
        expect(label.startsWith('buyer')).toBe(true);
      });
    });

    it('co-buyer labels should start with "coBuyer"', () => {
      Object.values(CoBuyerFieldLabels).forEach((label) => {
        expect(label.startsWith('coBuyer')).toBe(true);
      });
    });
  });
});
