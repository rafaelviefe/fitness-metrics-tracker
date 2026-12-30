import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { importWeightDataFromString } from './import-utils';
import { WeightRecord } from '../types';

describe('importWeightDataFromString', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    consoleWarnSpy.mockRestore();
  });

  it('should successfully parse and return valid weight records', () => {
    const validRecords: WeightRecord[] = [
      { id: '1', date: '2023-10-01T10:00:00.000Z', weight: 75.0 },
      { id: '2', date: '2023-10-02T10:00:00.000Z', weight: 74.5 },
    ];

    const jsonString = JSON.stringify(validRecords);
    const result = importWeightDataFromString(jsonString);

    expect(result).toEqual(validRecords);
    expect(consoleErrorSpy).not.toHaveBeenCalled();
    expect(consoleWarnSpy).not.toHaveBeenCalled();
  });

  it('should throw an error for malformed JSON strings', () => {
    const malformedJson = '{ "id": "1", invalid json...';

    expect(() => importWeightDataFromString(malformedJson)).toThrow('Invalid JSON format.');
    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
  });

  it('should throw an error if the imported JSON is not an array', () => {
    const notAnArrayJson = JSON.stringify({ id: '1', date: '2023-10-01T10:00:00.000Z', weight: 75.0 });

    expect(() => importWeightDataFromString(notAnArrayJson)).toThrow('Imported data must be an array of weight records.');
    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
  });

  it('should filter out and warn about individual malformed records within the array', () => {
    const mixedData = [
      { id: '1', date: '2023-10-01T10:00:00.000Z', weight: 75.0 }, // Valid
      { id: '2', date: 'invalid-date', weight: 74.5 },               // Invalid date
      { id: '3', weight: 70.0 },                                   // Missing date
      { date: '2023-10-03T10:00:00.000Z', weight: 72.0 },          // Missing id
      { id: '4', date: '2023-10-04T10:00:00.000Z', weight: 'heavy' }, // Invalid weight type
      null,
      'string-item'
    ];

    const jsonString = JSON.stringify(mixedData);
    const result = importWeightDataFromString(jsonString);

    expect(result).toEqual([
      { id: '1', date: '2023-10-01T10:00:00.000Z', weight: 75.0 }
    ]);
    expect(consoleWarnSpy).toHaveBeenCalledTimes(mixedData.length - 1);
  });

  it('should handle empty arrays correctly', () => {
    const jsonString = JSON.stringify([]);
    const result = importWeightDataFromString(jsonString);

    expect(result).toEqual([]);
    expect(consoleErrorSpy).not.toHaveBeenCalled();
    expect(consoleWarnSpy).not.toHaveBeenCalled();
  });
});
