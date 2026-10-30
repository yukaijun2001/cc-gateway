export function previewBillingExpression(input: { billing_expression?: string | null; tokens: Record<string, number>; request: Record<string, unknown> }): { cost: number; tier: unknown };
