import { WeightRecord } from '../types';

/**
 * Validates and parses imported JSON string into an array of WeightRecord.
 * Ensures that the input is a valid JSON array where each item conforms to the WeightRecord schema.
 * 
 * @param jsonString The raw JSON string to import.
 * @returns An array of validated WeightRecord objects.
 * @throws Error if the JSON is malformed or does not match the expected schema.
 */
export const importWeightDataFromString = (jsonString: string): WeightRecord[] => {
  let parsedData: unknown;
  
  try {
    parsedData = JSON.parse(jsonString);
  } catch (error) {
    console.error('ImportWeightData: Failed to parse JSON string.', error);
    throw new Error('Invalid JSON format.');
  }

  if (!Array.isArray(parsedData)) {
    console.error('ImportWeightData: Imported data is not an array.');
    throw new Error('Imported data must be an array of weight records.');
  }

  const validRecords: WeightRecord[] = [];

  for (const item of parsedData) {
    if (
      item &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      typeof item.date === 'string' &&
      !isNaN(Date.parse(item.date)) &&
      typeof item.weight === 'number' &&
      !isNaN(item.weight)
    ) {
      validRecords.push({
        id: item.id,
        date: item.date,
        weight: item.weight,
      });
    } else {
      console.warn('ImportWeightData: Encountered invalid record structure, skipping:', item);
    }
  }

  return validRecords;
};
