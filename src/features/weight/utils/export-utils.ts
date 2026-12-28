import { WeightRecord } from '../types';

/**
 * Exports an array of weight records as a downloadable JSON file.
 * @param records Array of WeightRecord to export.
 * @param filename Optional filename for the downloaded file.
 */
export const exportWeightData = (records: WeightRecord[], filename: string = 'weight-records.json'): void => {
  if (typeof window === 'undefined') {
    return;
  }

  const jsonString = JSON.stringify(records, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
};