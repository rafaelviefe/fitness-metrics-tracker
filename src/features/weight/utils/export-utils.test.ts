import { describe, it, expect } from 'vitest';
import { exportWeightDataToString } from './export-utils';
import { WeightRecord } from '../types';

describe('exportWeightDataToString', () => {
  const mockRecords: WeightRecord[] = [
    { id: '1', date: '2023-10-01T10:00:00.000Z', weight: 75.0 },
    { id: '2', date: '2023-10-02T10:00:00.000Z', weight: 74.5 },
  ];

  it('should format weight records into a valid pretty-printed JSON string', () => {
    const jsonString = exportWeightDataToString(mockRecords);
    expect(typeof jsonString).toBe('string');
    const parsed = JSON.parse(jsonString);
    expect(parsed).toEqual(mockRecords);
  });

  it('should handle empty records array', () => {
    const jsonString = exportWeightDataToString([]);
    expect(jsonString).toBe('[]');
  });
});
