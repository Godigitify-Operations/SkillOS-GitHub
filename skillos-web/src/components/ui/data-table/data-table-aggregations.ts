// ============================================================================
// DATA TABLE AGGREGATION UTILITIES
// ============================================================================
// Provides aggregation functions for pivot table functionality

/**
 * Supported aggregation function types
 */
export type AggregationFn = 'sum' | 'avg' | 'count' | 'min' | 'max' | 'median' | 'unique';

/**
 * Configuration for column aggregation
 */
export interface ColumnAggregationConfig {
  /** The column ID to aggregate */
  columnId: string;
  /** The aggregation function to apply */
  aggregationFn: AggregationFn;
  /** Optional display label (e.g., "Total", "Average") */
  label?: string;
  /** Optional number format options */
  formatOptions?: Intl.NumberFormatOptions;
}

/**
 * Result of an aggregation calculation
 */
export interface AggregationResult {
  columnId: string;
  aggregationFn: AggregationFn;
  value: number;
  label: string;
  formattedValue: string;
}

/**
 * Core aggregation functions
 */
export const aggregationFunctions: Record<AggregationFn, (values: number[]) => number> = {
  sum: (values) => values.reduce((a, b) => a + b, 0),

  avg: (values) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0,

  count: (values) => values.length,

  min: (values) => values.length ? Math.min(...values) : 0,

  max: (values) => values.length ? Math.max(...values) : 0,

  median: (values) => {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  },

  unique: (values) => new Set(values).size,
};

/**
 * Display labels for aggregation functions
 */
export const aggregationLabels: Record<AggregationFn, string> = {
  sum: 'Sum',
  avg: 'Average',
  count: 'Count',
  min: 'Min',
  max: 'Max',
  median: 'Median',
  unique: 'Unique',
};

/**
 * Extract numeric values from data for a specific column
 */
export function extractNumericValues<TData>(
  data: TData[],
  columnId: string,
  accessorFn?: (row: TData) => unknown
): number[] {
  return data
    .map((row) => {
      if (accessorFn) {
        return accessorFn(row);
      }
      // Handle nested property access (e.g., "user.name")
      const value = columnId.split('.').reduce((obj, key) => {
        if (obj && typeof obj === 'object' && key in obj) {
          return (obj as Record<string, unknown>)[key];
        }
        return undefined;
      }, row as unknown);
      return value;
    })
    .filter((val): val is number => typeof val === 'number' && !isNaN(val));
}

/**
 * Calculate aggregation for a column
 */
export function calculateAggregation<TData>(
  data: TData[],
  config: ColumnAggregationConfig,
  accessorFn?: (row: TData) => unknown
): AggregationResult {
  const values = extractNumericValues(data, config.columnId, accessorFn);
  const fn = aggregationFunctions[config.aggregationFn];
  const value = fn(values);

  const label = config.label || `${aggregationLabels[config.aggregationFn]} of ${config.columnId}`;

  const formatter = new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 2,
    ...config.formatOptions,
  });

  return {
    columnId: config.columnId,
    aggregationFn: config.aggregationFn,
    value,
    label,
    formattedValue: formatter.format(value),
  };
}

/**
 * Calculate multiple aggregations at once
 */
export function calculateAggregations<TData>(
  data: TData[],
  configs: ColumnAggregationConfig[],
  accessorFns?: Record<string, (row: TData) => unknown>
): AggregationResult[] {
  return configs.map((config) =>
    calculateAggregation(data, config, accessorFns?.[config.columnId])
  );
}

/**
 * Group data by multiple fields
 */
export function groupDataByFields<TData>(
  data: TData[],
  fields: string[]
): Map<string, TData[]> {
  const groups = new Map<string, TData[]>();

  for (const row of data) {
    const keyParts = fields.map((field) => {
      const value = field.split('.').reduce((obj, key) => {
        if (obj && typeof obj === 'object' && key in obj) {
          return (obj as Record<string, unknown>)[key];
        }
        return undefined;
      }, row as unknown);
      return String(value ?? 'undefined');
    });

    const key = keyParts.join('|||');

    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(row);
  }

  return groups;
}

/**
 * Calculate subtotals for grouped data
 */
export function calculateSubtotals<TData>(
  data: TData[],
  groupFields: string[],
  aggregations: ColumnAggregationConfig[],
  accessorFns?: Record<string, (row: TData) => unknown>
): Map<string, AggregationResult[]> {
  const groups = groupDataByFields(data, groupFields);
  const result = new Map<string, AggregationResult[]>();

  for (const [key, groupData] of groups) {
    result.set(key, calculateAggregations(groupData, aggregations, accessorFns));
  }

  return result;
}

/**
 * Format a number value based on aggregation type and options
 */
export function formatAggregationValue(
  value: number,
  aggregationFn: AggregationFn,
  options?: Intl.NumberFormatOptions
): string {
  // For count and unique, always show as integer
  if (aggregationFn === 'count' || aggregationFn === 'unique') {
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value);
  }

  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 2,
    ...options,
  }).format(value);
}
