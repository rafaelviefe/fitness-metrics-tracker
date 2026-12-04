import { WeightRecord } from '../types';
import { convertKgToLbs } from './weight-utils';

export interface ChartDataPoint {
  date: string;
  weight: number;
  formattedDate: string;
}

/**
 * Formats weight records into chart-ready data points, sorted chronologically
 * and converted according to unit preference with one decimal precision.
 */
export const formatWeightDataForChart = (
  records: WeightRecord[],
  unitPreference: 'kg' | 'lbs' = 'kg'
): ChartDataPoint[] => {
  return records
    .slice()
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map((record) => {
      const weightValue = unitPreference === 'lbs'
        ? convertKgToLbs(record.weight)
        : record.weight;

      const dateObj = new Date(record.date);
      const formattedDate = !isNaN(dateObj.getTime())
        ? dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : 'Invalid Date';

      return {
        date: record.date,
        weight: Number(weightValue.toFixed(1)),
        formattedDate,
      };
    });
};
