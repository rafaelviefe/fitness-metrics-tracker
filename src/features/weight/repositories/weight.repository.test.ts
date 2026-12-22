import { describe, it, expect, beforeEach, afterEach, vi, beforeAll, afterAll } from 'vitest';
import { WeightRepository } from './weight.repository';
import { StorageService } from '@/core/storage/storage.service';
import { WeightRecord } from '../types';

// Mock for StorageService to control localStorage interactions in tests
class MockStorageService implements StorageService {
  private data: { [key: string]: string } = {}; // Use string to simulate JSON.stringify
  public setItemFails: boolean = false; // Control flag for setItem failure
  public removeItemThrows: boolean = false; // Control flag for removeItem error logging
  public getItemThrows: boolean = false; // Control flag for getItem error logging

  getItem = vi.fn((key: string) => {
    if (this.getItemThrows) {
      // Simulate LocalStorageAdapter's behavior: log error
      console.error(`Error reading or parsing item from localStorage for key "${key}":`, new Error('Simulated ReadError'));
      return null; // getItem is expected to return null on error
    }
    // Simulate JSON.parse if data exists, otherwise return null
    return this.data[key] ? JSON.parse(this.data[key]) : null;
  });
  setItem = vi.fn((key: string, value: any) => {
    if (this.setItemFails) {
      // Simulate LocalStorageAdapter's behavior: log error and return false
      console.error(`Error writing item to localStorage for key "${key}":`, new Error('Simulated QuotaExceededError'));
      return false;
    }
    this.data[key] = JSON.stringify(value);
    return true; // Default to success
  });
  removeItem = vi.fn((key: string) => {
    if (this.removeItemThrows) {
      // Simulate LocalStorageAdapter's behavior: log error
      console.error(`Error removing item from localStorage for key "${key}":`, new Error('Simulated RemovalError'));
      return; // removeItem is void
    }
    delete this.data[key];
  });
  clear = vi.fn(() => {
    this.data = {};
  });
  length = 0;
  key = vi.fn();
}

describe('WeightRepository', () => {
  let storageService: MockStorageService;
  let weightRepository: WeightRepository;
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  // Mock crypto.randomUUID to return predictable IDs for tests
  const mockUUIDs = ['id-1', 'id-2', 'id-3', 'id-4', 'id-5', 'id-6'];
  let uuidIndex = 0;
  beforeAll(() => {
    vi.spyOn(crypto, 'randomUUID').mockImplementation(() => {
      const uuid = mockUUIDs[uuidIndex % mockUUIDs.length];
      uuidIndex++;
      return uuid;
    });
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    storageService = new MockStorageService();
    weightRepository = new WeightRepository(storageService);
    // Reset UUID index for each test
    uuidIndex = 0;
    // Spy on console warnings and errors without printing them during tests
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.clearAllMocks();
    consoleWarnSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });

  it('should return an empty array if no weight records exist', () => {
    expect(weightRepository.getWeightRecords()).toEqual([]);
    expect(storageService.getItem).toHaveBeenCalledWith('weightRecords');
  });

  it('should add a new weight record and return it if storage is successful', () => {
    const newRecord = weightRepository.addWeightRecord(75, '2023-01-01T10:00:00.000Z');
    expect(newRecord).toEqual({
      id: 'id-1',
      date: '2023-01-01T10:00:00.000Z',
      weight: 75,
    });
    expect(storageService.setItem).toHaveBeenCalledWith('weightRecords', [newRecord]);
    expect(weightRepository.getWeightRecords()).toEqual([newRecord]);
  });

  it('should return null and not persist the record if storageService.setItem fails', () => {
    // Make setItem return false to simulate storage failure
    (storageService.setItem as vi.Mock).mockReturnValueOnce(false);

    const newRecord = weightRepository.addWeightRecord(75, '2023-01-01T10:00:00.000Z');

    expect(newRecord).toBeNull(); // Should return null on failure
    expect(storageService.setItem).toHaveBeenCalledTimes(1); // setItem was attempted
    expect(consoleErrorSpy).toHaveBeenCalledTimes(1); // Error should be logged by repository
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      `WeightRepository: Failed to store new record with ID id-1. Storage operation returned false.`
    );
    // Verify that getWeightRecords still returns an empty array, as the failed record should not be considered added
    expect(weightRepository.getWeightRecords()).toEqual([]);
  });

  it('should add multiple weight records', () => {
    const record1 = weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z');
    const record2 = weightRepository.addWeightRecord(71, '2023-01-02T10:00:00.000Z');
    expect(storageService.setItem).toHaveBeenCalledTimes(2);
    expect(weightRepository.getWeightRecords()).toEqual([record1, record2]);
  });

  it('should update an existing weight record',
    () => {
      const record1 = weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z');
      const updatedRecord = { ...record1!, weight: 70.5 };
      const result = weightRepository.updateWeightRecord(updatedRecord);

      expect(result).toEqual(updatedRecord);
      expect(storageService.setItem).toHaveBeenCalledTimes(2); // one for add, one for update
      expect(storageService.setItem).toHaveBeenCalledWith('weightRecords', [updatedRecord]);
      expect(weightRepository.getWeightRecords()).toEqual([updatedRecord]);
    });

  it('should handle partial updates correctly', () => {
    const record1 = weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z');
    // Pass only id and weight, omitting date
    const partialUpdate = { id: record1!.id, weight: 72.5 } as WeightRecord;
    const result = weightRepository.updateWeightRecord(partialUpdate);

    expect(result).toEqual({
      id: record1!.id,
      date: '2023-01-01T10:00:00.000Z',
      weight: 72.5,
    });
    expect(weightRepository.getWeightRecords()).toEqual([result]);
  });

  it('should return null and not update the record if storageService.setItem fails during update', () => {
    const record1 = weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z');
    const updatedRecord = { ...record1!, weight: 80 };

    // Make the next setItem call return false (for update)
    (storageService.setItem as vi.Mock).mockReturnValueOnce(false);

    const result = weightRepository.updateWeightRecord(updatedRecord);

    expect(result).toBeNull();
    expect(consoleErrorSpy.mock.calls.some(call => call[0].includes('Failed to update record'))).toBe(true);
    // Should remain with original record data
    expect(weightRepository.getWeightRecords()).toEqual([record1]);
  });

  it('should return null and log a warning if trying to update a non-existent record', () => {
    const nonExistentRecord: WeightRecord = { id: 'non-existent', date: '2023-01-01T10:00:00.000Z', weight: 80 };
    const result = weightRepository.updateWeightRecord(nonExistentRecord);

    expect(result).toBeNull();
    expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
    expect(consoleWarnSpy).toHaveBeenCalledWith(
      `WeightRepository: Record with ID ${nonExistentRecord.id} not found for update.`
    );
    expect(storageService.setItem).not.toHaveBeenCalledWith('weightRecords', expect.any(Array)); // No save operation
  });

  it('should delete an existing weight record', () => {
    const record1 = weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z');
    const record2 = weightRepository.addWeightRecord(71, '2023-01-02T10:00:00.000Z');

    const isDeleted = weightRepository.deleteWeightRecord(record1!.id);
    expect(isDeleted).toBe(true);
    expect(storageService.setItem).toHaveBeenCalledTimes(3); // two for adds, one for delete
    expect(storageService.setItem).toHaveBeenCalledWith('weightRecords', [record2]);
    expect(weightRepository.getWeightRecords()).toEqual([record2]);
  });

  it('should return false and log a warning if trying to delete a non-existent record', () => {
    weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z'); // Add one record
    const isDeleted = weightRepository.deleteWeightRecord('non-existent-id');

    expect(isDeleted).toBe(false);
    expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
    expect(consoleWarnSpy).toHaveBeenCalledWith(
      'WeightRepository: Record with ID non-existent-id not found for deletion.'
    );
    expect(storageService.setItem).toHaveBeenCalledTimes(1); // Only for the initial add
  });

  it('should clear all weight records', () => {
    weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z');
    weightRepository.addWeightRecord(71, '2023-01-02T10:00:00.000Z');

    weightRepository.clearAllWeightRecords();
    expect(storageService.removeItem).toHaveBeenCalledWith('weightRecords');
    expect(weightRepository.getWeightRecords()).toEqual([]);
  });

  it('should handle underlying storage errors or persistence state during clearAllWeightRecords gracefully', () => {
    weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z');
    storageService.removeItemThrows = true;

    expect(() => weightRepository.clearAllWeightRecords()).not.toThrow();
    expect(storageService.removeItem).toHaveBeenCalledWith('weightRecords');
    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      'Error removing item from localStorage for key "weightRecords":',
      expect.any(Error)
    );
  });

  it('should handle errors from storageService.getItem gracefully by logging an error and returning empty array', () => {
    // Simulate storageService.getItem throwing an error (e.g., due to an underlying storage access issue)
    // This will trigger the try-catch block within WeightRepository.getWeightRecords()
    (storageService.getItem as vi.Mock).mockImplementationOnce(() => {
      throw new Error('Simulated storage access error');
    });

    const records = weightRepository.getWeightRecords();
    expect(records).toEqual([]);
    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      'WeightRepository: Error getting weight records, returning empty array.',
      expect.any(Error)
    );
  });

  it('should filter out malformed individual records gracefully', () => {
    const goodRecord: WeightRecord = { id: 'id-good', date: '2023-01-01T10:00:00.000Z', weight: 70 };
    const badRecord = { id: 'id-bad', date: '2023-01-01T10:00:00.000Z' }; // Missing weight
    const malformedRecord = 'not an object'; // Not an object

    // Directly set mock storage data with a mix of good and bad records
    (storageService.getItem as vi.Mock).mockReturnValueOnce([
      goodRecord,
      badRecord,
      malformedRecord
    ]);

    const records = weightRepository.getWeightRecords();
    expect(records).toEqual([goodRecord]); // Only the good record should remain
    expect(consoleErrorSpy).not.toHaveBeenCalled(); // No error should be logged for filtering malformed individual records
  });

  it('should use current ISO string date if not provided when adding a record', () => {
    vi.useFakeTimers();
    const now = new Date('2023-10-27T14:30:00.000Z');
    vi.setSystemTime(now);

    const newRecord = weightRepository.addWeightRecord(80);
    expect(newRecord!.date).toBe(now.toISOString());
    expect(newRecord!.weight).toBe(80);

    vi.useRealTimers();
  });

  describe('getLatestWeightRecord', () => {
    it('should return null if no records exist', () => {
      expect(weightRepository.getLatestWeightRecord()).toBeNull();
    });

    it('should return the single record if only one exists', () => {
      const record1 = weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z');
      expect(weightRepository.getLatestWeightRecord()).toEqual(record1);
    });

    it('should return the record with the most recent date from multiple records', () => {
      const record1 = weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z');
      const record2 = weightRepository.addWeightRecord(71, '2023-01-02T10:00:00.000Z');
      const record3 = weightRepository.addWeightRecord(72, '2023-01-01T09:00:00.000Z'); // Earlier date

      expect(weightRepository.getLatestWeightRecord()).toEqual(record2);
    });

    it('should handle records added out of chronological order correctly', () => {
      const recordEarly = weightRepository.addWeightRecord(65, '2023-01-01T08:00:00.000Z');
      const recordMid = weightRepository.addWeightRecord(67, '2023-01-01T10:00:00.000Z');
      const recordLate = weightRepository.addWeightRecord(68, '2023-01-01T12:00:00.000Z');
      const recordNewest = weightRepository.addWeightRecord(69, '2023-01-02T09:00:00.000Z');

      expect(weightRepository.getLatestWeightRecord()).toEqual(recordNewest);
    });

    it('should return the record with the most recent date and highest ID if dates are identical', () => {
      // Reset UUID index to ensure specific IDs for this test
      uuidIndex = 0;
      vi.spyOn(crypto, 'randomUUID').mockReturnValueOnce('id-A');
      weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z');

      vi.spyOn(crypto, 'randomUUID').mockReturnValueOnce('id-C'); // Higher ID
      const recordLatestB = weightRepository.addWeightRecord(71, '2023-01-02T10:00:00.000Z');

      vi.spyOn(crypto, 'randomUUID').mockReturnValueOnce('id-B'); // Lower ID but same latest date
      weightRepository.addWeightRecord(72, '2023-01-02T10:00:00.000Z');

      expect(weightRepository.getLatestWeightRecord()).toEqual(recordLatestB);
    });
  });

  describe('getOldestWeightRecord', () => {
    it('should return null if no records exist', () => {
      expect(weightRepository.getOldestWeightRecord()).toBeNull();
    });

    it('should return the single record if only one exists', () => {
      const record1 = weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z');
      expect(weightRepository.getOldestWeightRecord()).toEqual(record1);
    });

    it('should return the record with the earliest date from multiple records', () => {
      const record1 = weightRepository.addWeightRecord(70, '2023-01-02T10:00:00.000Z');
      const oldestRecord = weightRepository.addWeightRecord(71, '2023-01-01T10:00:00.000Z');
      const record3 = weightRepository.addWeightRecord(72, '2023-01-03T09:00:00.000Z');

      expect(weightRepository.getOldestWeightRecord()).toEqual(oldestRecord);
    });

    it('should handle records added out of chronological order correctly', () => {
      const recordMid = weightRepository.addWeightRecord(67, '2023-01-01T10:00:00.000Z');
      const recordLate = weightRepository.addWeightRecord(68, '2023-01-01T12:00:00.000Z');
      const recordNewest = weightRepository.addWeightRecord(69, '2023-01-02T09:00:00.000Z');
      const recordEarliest = weightRepository.addWeightRecord(65, '2023-01-01T08:00:00.000Z');

      expect(weightRepository.getOldestWeightRecord()).toEqual(recordEarliest);
    });

    it('should return the record with the earliest date and lowest ID if dates are identical', () => {
      // Reset UUID index to ensure specific IDs for this test
      uuidIndex = 0;
      vi.spyOn(crypto, 'randomUUID').mockReturnValueOnce('id-B'); // Higher ID than 'id-A'
      const record1 = weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z');

      vi.spyOn(crypto, 'randomUUID').mockReturnValueOnce('id-A'); // Lower ID
      const oldestRecordTie = weightRepository.addWeightRecord(71, '2023-01-01T10:00:00.000Z');

      vi.spyOn(crypto, 'randomUUID').mockReturnValueOnce('id-C'); // Higher ID, same date
      weightRepository.addWeightRecord(72, '2023-01-01T10:00:00.000Z');

      expect(weightRepository.getOldestWeightRecord()).toEqual(oldestRecordTie);
    });

    it('should ignore malformed records when finding the oldest weight', () => {
      const goodRecord1 = weightRepository.addWeightRecord(70, '2023-01-02T10:00:00.000Z');
      const malformedRecord = { id: 'malf', date: '2023-01-01T10:00:00.000Z' }; // Malformed, but earliest date
      const goodRecord2 = weightRepository.addWeightRecord(60, '2023-01-01T11:00:00.000Z'); // Second earliest valid
      const goodRecordEarliest = weightRepository.addWeightRecord(55, '2023-01-01T09:00:00.000Z'); // Earliest valid

      // Manually add malformed record to the storage mock to simulate a persisted bad state
      (storageService.getItem as vi.Mock).mockReturnValueOnce([
        goodRecord1,
        malformedRecord,
        goodRecord2,
        goodRecordEarliest
      ]);

      expect(weightRepository.getOldestWeightRecord()).toEqual(goodRecordEarliest);
      expect(consoleErrorSpy).not.toHaveBeenCalled(); // No error for filtering malformed records
    });
  });

  describe('getLowestWeightRecord', () => {
    it('should return null if no records exist', () => {
      expect(weightRepository.getLowestWeightRecord()).toBeNull();
    });

    it('should return the single record if only one exists', () => {
      const record1 = weightRepository.addWeightRecord(60.5, '2023-01-01T10:00:00.000Z');
      expect(weightRepository.getLowestWeightRecord()).toEqual(record1);
    });

    it('should return the record with the minimum weight from multiple records', () => {
      weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z');
      const lowestRecord = weightRepository.addWeightRecord(60, '2023-01-02T10:00:00.000Z');
      weightRepository.addWeightRecord(65, '2023-01-03T10:00:00.000Z');

      expect(weightRepository.getLowestWeightRecord()).toEqual(lowestRecord);
    });

    it('should return the oldest record among those with the same lowest weight', () => {
      // Reset UUID index for this specific test block
      uuidIndex = 0;

      const recordMid = weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z'); // id-1
      const recordLowestOldest = weightRepository.addWeightRecord(60, '2023-01-02T09:00:00.000Z'); // id-2 - oldest date with lowest weight
      const recordHighest = weightRepository.addWeightRecord(75, '2023-01-03T10:00:00.000Z'); // id-3
      const recordLowestNewer = weightRepository.addWeightRecord(60, '2023-01-02T11:00:00.000Z'); // id-4 - newer date with lowest weight
      const recordLowestNewest = weightRepository.addWeightRecord(60, '2023-01-04T10:00:00.000Z'); // id-5 - newest date with lowest weight

      expect(weightRepository.getLowestWeightRecord()).toEqual(recordLowestOldest);
    });

    it('should handle records with decimal weights correctly', () => {
      weightRepository.addWeightRecord(68.1, '2023-01-01T10:00:00.000Z');
      weightRepository.addWeightRecord(67.9, '2023-01-02T10:00:00.000Z');
      const lowestDecimalRecord = weightRepository.addWeightRecord(67.5, '2023-01-03T10:00:00.000Z');
      weightRepository.addWeightRecord(68.0, '2023-01-04T10:00:00.000Z');

      expect(weightRepository.getLowestWeightRecord()).toEqual(lowestDecimalRecord);
    });

    it('should ignore malformed records when finding the lowest weight', () => {
      const goodRecord1 = weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z');
      const malformedRecord = { id: 'malf', date: '2023-01-02T10:00:00.000Z' }; // Missing weight
      const goodRecord2 = weightRepository.addWeightRecord(60, '2023-01-03T10:00:00.000Z');

      // Manually add malformed record to the storage mock to simulate a persisted bad state
      (storageService.getItem as vi.Mock).mockReturnValueOnce([
        goodRecord1,
        malformedRecord,
        goodRecord2
      ]);

      expect(weightRepository.getLowestWeightRecord()).toEqual(goodRecord2);
      expect(consoleErrorSpy).not.toHaveBeenCalled(); // No error for filtering malformed records
    });
  });

  describe('getHighestWeightRecord', () => {
    it('should return null if no records exist', () => {
      expect(weightRepository.getHighestWeightRecord()).toBeNull();
    });

    it('should return the single record if only one exists', () => {
      const record1 = weightRepository.addWeightRecord(85.5, '2023-01-01T10:00:00.000Z');
      expect(weightRepository.getHighestWeightRecord()).toEqual(record1);
    });

    it('should return the record with the maximum weight from multiple records', () => {
      weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z');
      const highestRecord = weightRepository.addWeightRecord(90, '2023-01-02T10:00:00.000Z');
      weightRepository.addWeightRecord(85, '2023-01-03T10:00:00.000Z');

      expect(weightRepository.getHighestWeightRecord()).toEqual(highestRecord);
    });

    it('should return the oldest record among those with the same highest weight', () => {
      // Reset UUID index for this specific test block
      uuidIndex = 0;

      weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z'); // id-1
      const recordHighestOldest = weightRepository.addWeightRecord(90, '2023-01-02T09:00:00.000Z'); // id-2 - oldest date with highest weight
      weightRepository.addWeightRecord(65, '2023-01-03T10:00:00.000Z'); // id-3
      weightRepository.addWeightRecord(90, '2023-01-02T11:00:00.000Z'); // id-4 - newer date with highest weight
      weightRepository.addWeightRecord(90, '2023-01-04T10:00:00.000Z'); // id-5 - newest date with highest weight

      expect(weightRepository.getHighestWeightRecord()).toEqual(recordHighestOldest);
    });

    it('should handle records with decimal weights correctly', () => {
      weightRepository.addWeightRecord(88.1, '2023-01-01T10:00:00.000Z');
      weightRepository.addWeightRecord(89.9, '2023-01-02T10:00:00.000Z');
      const highestDecimalRecord = weightRepository.addWeightRecord(90.5, '2023-01-03T10:00:00.000Z');
      weightRepository.addWeightRecord(89.0, '2023-01-04T10:00:00.000Z');

      expect(weightRepository.getHighestWeightRecord()).toEqual(highestDecimalRecord);
    });

    it('should ignore malformed records when finding the highest weight', () => {
      const goodRecord1 = weightRepository.addWeightRecord(80, '2023-01-01T10:00:00.000Z');
      const malformedRecord = { id: 'malf', date: '2023-01-02T10:00:00.000Z' }; // Missing weight
      const goodRecord2 = weightRepository.addWeightRecord(90, '2023-01-03T10:00:00.000Z');

      // Manually add malformed record to the storage mock to simulate a persisted bad state
      (storageService.getItem as vi.Mock).mockReturnValueOnce([
        goodRecord1,
        malformedRecord,
        goodRecord2
      ]);

      expect(weightRepository.getHighestWeightRecord()).toEqual(goodRecord2);
      expect(consoleErrorSpy).not.toHaveBeenCalled(); // No error for filtering malformed records
    });
  });

  describe('getAverageWeight', () => {
    it('should return null if no records exist', () => {
      expect(weightRepository.getAverageWeight()).toBeNull();
    });

    it('should return the weight of the single record if only one exists', () => {
      weightRepository.addWeightRecord(75, '2023-01-01T10:00:00.000Z');
      expect(weightRepository.getAverageWeight()).toBe(75);
    });

    it('should calculate the average weight correctly for multiple records', () => {
      weightRepository.addWeightRecord(70, '2023-01-01T10:00:00.000Z');
      weightRepository.addWeightRecord(80, '2023-01-02T10:00:00.000Z');
      weightRepository.addWeightRecord(75, '2023-01-03T10:00:00.000Z');
      // (70 + 80 + 75) / 3 = 225 / 3 = 75
      expect(weightRepository.getAverageWeight()).toBe(75);
    });

    it('should calculate the average weight correctly for records with decimal values', () => {
      weightRepository.addWeightRecord(68.5, '2023-01-01T10:00:00.000Z');
      weightRepository.addWeightRecord(70.0, '2023-01-02T10:00:00.000Z');
      weightRepository.addWeightRecord(71.5, '2023-01-03T10:00:00.000Z');
      // (68.5 + 70.0 + 71.5) / 3 = 210 / 3 = 70
      expect(weightRepository.getAverageWeight()).toBe(70);
    });

    it('should ignore malformed records when calculating average weight', () => {
      const goodRecord1: WeightRecord = { id: 'id-good-1', date: '2023-01-01T10:00:00.000Z', weight: 60 };
      const badRecord = { id: 'id-bad', date: '2023-01-02T10:00:00.000Z' }; // Missing weight
      const goodRecord2: WeightRecord = { id: 'id-good-2', date: '2023-01-03T10:00:00.000Z', weight: 70 };

      // Manually set mock storage data with a mix of good and bad records
      (storageService.getItem as vi.Mock).mockReturnValueOnce([
        goodRecord1,
        badRecord,
        goodRecord2
      ]);

      // Only goodRecord1 and goodRecord2 should be included in the average
      // (60 + 70) / 2 = 65
      expect(weightRepository.getAverageWeight()).toBe(65);
      expect(consoleErrorSpy).not.toHaveBeenCalled(); // No error for filtering malformed records
    });

    it('should return null if all records are malformed', () => {
      const badRecord1 = { id: 'id-bad-1', date: '2023-01-01T10:00:00.000Z' };
      const badRecord2 = { id: 'id-bad-2', weight: 70 };

      (storageService.getItem as vi.Mock).mockReturnValueOnce([
        badRecord1,
        badRecord2
      ]);

      expect(weightRepository.getAverageWeight()).toBeNull();
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });
  });

  describe('setTargetWeight', () => {
    it('should successfully store a target weight (number)', () => {
      const targetWeightValue = 70.5;
      const result = weightRepository.setTargetWeight(targetWeightValue);
      expect(result).toBe(true);
      expect(storageService.setItem).toHaveBeenCalledWith('targetWeight', targetWeightValue);
      expect(storageService.getItem('targetWeight')).toBe(targetWeightValue);
      expect(consoleErrorSpy).not.toHaveBeenCalled(); // No errors expected
    });

    it('should successfully remove the target weight when given null', () => {
      // First, set a value to ensure it's there to be removed
      weightRepository.setTargetWeight(70);
      (storageService.setItem as vi.Mock).mockClear(); // Clear setItem call for previous action

      const result = weightRepository.setTargetWeight(null);
      expect(result).toBe(true);
      expect(storageService.removeItem).toHaveBeenCalledWith('targetWeight');
      expect(storageService.getItem('targetWeight')).toBeNull(); // Verify removal via mock
      expect(consoleErrorSpy).not.toHaveBeenCalled(); // No errors expected
    });

    it('should return false if storing a target weight fails (setItem returns false)', () => {
      storageService.setItemFails = true; // Activate failure mode in mock

      const targetWeightValue = 72;
      const result = weightRepository.setTargetWeight(targetWeightValue);
      expect(result).toBe(false);
      expect(storageService.setItem).toHaveBeenCalledWith('targetWeight', targetWeightValue);
      // Expect console.error to be called by the mock's setItem implementation (simulating adapter)
      expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        `Error writing item to localStorage for key "targetWeight":`,
        expect.any(Error)
      );
    });

    it('should return true for removing target weight, even if underlying removeItem logs an error', () => {
      storageService.removeItemThrows = true; // Activate error logging mode in mock removeItem

      const result = weightRepository.setTargetWeight(null);
      expect(result).toBe(true); // Repository's perspective: it initiated removal, didn't get an error back
      expect(storageService.removeItem).toHaveBeenCalledWith('targetWeight');
      // Expect console.error to be called by the mock's removeItem implementation (simulating adapter)
      expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        `Error removing item from localStorage for key "targetWeight":`,
        expect.any(Error)
      );
    });
  });

  describe('getTargetWeight', () => {
    it('should return null if no target weight exists in storage', () => {
      storageService.getItem.mockReturnValueOnce(null);
      expect(weightRepository.getTargetWeight()).toBeNull();
      expect(storageService.getItem).toHaveBeenCalledWith('targetWeight');
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    it('should return the stored target weight if a valid target weight exists in storage', () => {
      const storedTargetWeight = 70.5;
      storageService.getItem.mockReturnValueOnce(storedTargetWeight);
      expect(weightRepository.getTargetWeight()).toBe(storedTargetWeight);
      expect(storageService.getItem).toHaveBeenCalledWith('targetWeight');
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    it('should return null and log an error for a malformed target weight (e.g., a non-numeric string) in storage', () => {
      storageService.getItem.mockReturnValueOnce('not-a-number');
      expect(weightRepository.getTargetWeight()).toBeNull();
      expect(storageService.getItem).toHaveBeenCalledWith('targetWeight');
      expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'WeightRepository: Stored target weight is not a valid number, returning null.',
        'not-a-number'
      );
    });

    it('should return null if the stored target weight is not a number (e.g., object)', () => {
      storageService.getItem.mockReturnValueOnce({ value: 70 });
      expect(weightRepository.getTargetWeight()).toBeNull();
      expect(storageService.getItem).toHaveBeenCalledWith('targetWeight');
      expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'WeightRepository: Stored target weight is not a valid number, returning null.',
        { value: 70 }
      );
    });

    it('should return null if storageService.getItem throws an error', () => {
      // Configure the mock getItem to throw an error for this call
      storageService.getItemThrows = true;
      
      expect(weightRepository.getTargetWeight()).toBeNull();
      expect(storageService.getItem).toHaveBeenCalledWith('targetWeight');
      // The error should be logged by the LocalStorageAdapter, not the repository in this case.
      // The repository will receive `null` from `getItem` due to LocalStorageAdapter's error handling.
      expect(consoleErrorSpy).toHaveBeenCalledTimes(1); // Once from mock adapter
    });

    it('should return null if the stored value is an empty string (parsed as string, then validated)', () => {
      storageService.getItem.mockReturnValueOnce('');
      expect(weightRepository.getTargetWeight()).toBeNull();
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'WeightRepository: Stored target weight is not a valid number, returning null.',
        ''
      );
    });

    it('should return 0 if the stored value is 0, as 0 is a valid number', () => {
      storageService.getItem.mockReturnValueOnce(0);
      expect(weightRepository.getTargetWeight()).toBe(0);
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });
  });
});
