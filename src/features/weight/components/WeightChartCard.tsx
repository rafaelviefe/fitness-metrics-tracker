import * as React from 'react';
import { Card } from '@/components/ui/Card';
import { WeightRecord } from '../types';
import { cn } from '@/lib/utils';
import { formatWeightDataForChart } from '../utils/chart-utils';

interface WeightChartCardProps extends React.HTMLAttributes<HTMLDivElement> {
  records: WeightRecord[];
  label: string;
  unitPreference?: 'kg' | 'lbs';
}

export const WeightChartCard = React.forwardRef<HTMLDivElement, WeightChartCardProps>(
  ({ records, label, className, unitPreference = 'kg', ...props }, ref) => {
    const chartData = formatWeightDataForChart(records, unitPreference);

    return (
      <Card ref={ref} className={cn('flex flex-col', className)} {...props}>
        <h3 className="text-lg font-semibold text-neutral-800 dark:text-neutral-100 mb-4">{label}</h3>
        {chartData.length === 0 ? (
          <p className="text-neutral-500 dark:text-neutral-400">No weight data available for chart.</p>
        ) : (
          <div className="space-y-2">
            {chartData.map((point) => (
              <div key={point.date} className="flex justify-between items-center text-sm">
                <span className="text-neutral-600 dark:text-neutral-400">{point.formattedDate}</span>
                <span className="font-medium text-neutral-900 dark:text-neutral-50">
                  {point.weight} {unitPreference}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    );
  }
);

WeightChartCard.displayName = 'WeightChartCard';
