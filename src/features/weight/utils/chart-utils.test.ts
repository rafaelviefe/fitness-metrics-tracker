import { describe, it, expect } from 'vitest';
import { WeightRecord } from '../types';
import { convertKgToLbs } from './weight-utils';
import { formatWeightDataForChart } from './chart-utils';

describe('formatWeightDataForChart', () => {
  it('should format records correctly in kg and sort them chronologically (oldest first)', () => {
    const records: WeightRecord[] = [
      { id: '2', date: '2023-10-02T10:00:00.000Z', weight: 75.2 },
      { id: '1', date: '2023-10-01T10:00:00.000Z', weight: 76.0 },
    ];

    const result = formatWeightDataForChart(records, 'kg');

    expect(result).toEqual([
      {
        date: '2023-10-01T10:00:00.000Z',
        weight: 76.0,
        formattedDate: 'Oct 1, 2023',
      },
      {
        date: '2023-10-02T10:00:00.000Z',
        weight: 75.2,
        formattedDate: 'Oct 2, 2023',
      },
    ]);
  });

  it('should convert weights to lbs when unitPreference is lbs', () => {
    const records: WeightRecord[] = [
      { id: '1', date: '2023-10-01T10:00:00.000Z', weight: 50 },
    ];

    const result = formatWeightDataForChart(records, 'lbs');

    expect(result[0].weight).toBeCloseTo(convertKgToLbs(50), 1);
    expect(result[0].formattedDate).toBe('Oct 1, 2023');
  });

  it('should handle empty records array gracefully', () => {
    const result = formatWeightDataForChart([], 'kg');
    expect(result).toEqual([]);
  });

  it('should handle invalid dates gracefully', () => {
    const records: WeightRecord[] = [
      { id: '1', date: 'not-a-date', weight: 70 },
    ];

    const result = formatWeightDataForChart(records, 'kg');
    expect(result[0].formattedDate).toBe('Invalid Date');
  });
});
