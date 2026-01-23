/**
 * Utility for building DocuSign text tabs from field mappings
 */

import type {
  AgentFieldLabel,
  BuyerFieldLabel,
  CoBuyerFieldLabel,
  AutoPopulatedFieldLabel,
} from '../constants/docusign-tab-labels';

/**
 * Union type of all valid DocuSign field labels
 */
type FieldLabel =
  | AgentFieldLabel
  | BuyerFieldLabel
  | CoBuyerFieldLabel
  | AutoPopulatedFieldLabel;

/**
 * Build text tabs from an array of field mappings
 *
 * @param mappings - Array of field mappings with label, value, and optional fallback
 * @returns Array of text tabs with tabLabel and value
 *
 * @example
 * ```typescript
 * const textTabs = buildTextTabs([
 *   { label: AgentFieldLabels.agentEmail, value: user.email },
 *   { label: AgentFieldLabels.agentPhone, value: user.phone, fallback: '' },
 * ]);
 * ```
 */
export function buildTextTabs(
  mappings: Array<{
    label: FieldLabel;
    value: string | undefined | null;
    fallback?: string;
  }>,
): { tabLabel: string; value: string }[] {
  return mappings.map(({ label, value, fallback = 'TODO' }) => ({
    tabLabel: label,
    value: value || fallback,
  }));
}
