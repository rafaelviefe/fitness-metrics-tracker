import { WeightRecord } from '../types';

/**
 * Formats all weight records into a downloadable JSON string.
 * @param records Array of WeightRecord to export.
 * @returns A pretty-printed JSON string containing the weight records.
 */
export const exportWeightDataToString = (records: WeightRecord[]): string => {
  return JSON.stringify(records, null, 2);
};
