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
      expect(AgentFieldLabels.commissionOtherAmount).toBe(
        'commissionOtherAmount',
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
    it('should have numbered co-buyer field labels for co-buyer 1', () => {
      expect(CoBuyerFieldLabels.coBuyer1FullName).toBe('coBuyer1FullName');
      expect(CoBuyerFieldLabels.coBuyer1Email).toBe('coBuyer1Email');
      expect(CoBuyerFieldLabels.coBuyer1Phone).toBe('coBuyer1Phone');
      expect(CoBuyerFieldLabels.coBuyer1StreetAddressLine).toBe(
        'coBuyer1StreetAddressLine',
      );
      expect(CoBuyerFieldLabels.coBuyer1CityStateZipLine).toBe(
        'coBuyer1CityStateZipLine',
      );
    });

    it('should have numbered co-buyer field labels for co-buyer 2', () => {
      expect(CoBuyerFieldLabels.coBuyer2FullName).toBe('coBuyer2FullName');
      expect(CoBuyerFieldLabels.coBuyer2Email).toBe('coBuyer2Email');
      expect(CoBuyerFieldLabels.coBuyer2Phone).toBe('coBuyer2Phone');
      expect(CoBuyerFieldLabels.coBuyer2StreetAddressLine).toBe(
        'coBuyer2StreetAddressLine',
      );
      expect(CoBuyerFieldLabels.coBuyer2CityStateZipLine).toBe(
        'coBuyer2CityStateZipLine',
      );
    });

    it('should have numbered co-buyer field labels for co-buyer 3', () => {
      expect(CoBuyerFieldLabels.coBuyer3FullName).toBe('coBuyer3FullName');
      expect(CoBuyerFieldLabels.coBuyer3Email).toBe('coBuyer3Email');
      expect(CoBuyerFieldLabels.coBuyer3Phone).toBe('coBuyer3Phone');
      expect(CoBuyerFieldLabels.coBuyer3StreetAddressLine).toBe(
        'coBuyer3StreetAddressLine',
      );
      expect(CoBuyerFieldLabels.coBuyer3CityStateZipLine).toBe(
        'coBuyer3CityStateZipLine',
      );
    });

    it('should have numbered co-buyer field labels for co-buyer 4', () => {
      expect(CoBuyerFieldLabels.coBuyer4FullName).toBe('coBuyer4FullName');
      expect(CoBuyerFieldLabels.coBuyer4Email).toBe('coBuyer4Email');
      expect(CoBuyerFieldLabels.coBuyer4Phone).toBe('coBuyer4Phone');
      expect(CoBuyerFieldLabels.coBuyer4StreetAddressLine).toBe(
        'coBuyer4StreetAddressLine',
      );
      expect(CoBuyerFieldLabels.coBuyer4CityStateZipLine).toBe(
        'coBuyer4CityStateZipLine',
      );
    });

    it('should have exactly 20 co-buyer field labels (4 co-buyers × 5 fields)', () => {
      expect(Object.keys(CoBuyerFieldLabels)).toHaveLength(20);
    });
  });

  describe('AutoPopulatedFieldLabels', () => {
    it('should have the expected buyer auto-populated field labels', () => {
      // Buyer signature and date signed fields
      expect(AutoPopulatedFieldLabels.buyerSignature).toBe('buyerSignature');
      expect(AutoPopulatedFieldLabels.buyerDateSigned).toBe('buyerDateSigned');
    });

    it('should have numbered co-buyer signature fields (1-4)', () => {
      expect(AutoPopulatedFieldLabels.coBuyer1Signature).toBe(
        'coBuyer1Signature',
      );
      expect(AutoPopulatedFieldLabels.coBuyer2Signature).toBe(
        'coBuyer2Signature',
      );
      expect(AutoPopulatedFieldLabels.coBuyer3Signature).toBe(
        'coBuyer3Signature',
      );
      expect(AutoPopulatedFieldLabels.coBuyer4Signature).toBe(
        'coBuyer4Signature',
      );
    });

    it('should have numbered co-buyer date signed fields (1-4)', () => {
      expect(AutoPopulatedFieldLabels.coBuyer1DateSigned).toBe(
        'coBuyer1DateSigned',
      );
      expect(AutoPopulatedFieldLabels.coBuyer2DateSigned).toBe(
        'coBuyer2DateSigned',
      );
      expect(AutoPopulatedFieldLabels.coBuyer3DateSigned).toBe(
        'coBuyer3DateSigned',
      );
      expect(AutoPopulatedFieldLabels.coBuyer4DateSigned).toBe(
        'coBuyer4DateSigned',
      );
    });

    it('should have exactly 10 auto-populated field labels (buyer + 4 co-buyers × 2 fields)', () => {
      expect(Object.keys(AutoPopulatedFieldLabels)).toHaveLength(10);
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
