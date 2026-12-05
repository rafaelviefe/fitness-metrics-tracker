import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import * as React from 'react';
import { WeightChartCard } from './WeightChartCard';
import { WeightRecord } from '../types';
import { convertKgToLbs } from '../utils/weight-utils';

describe('WeightChartCard', () => {
  const mockRecords: WeightRecord[] = [
    { id: '1', date: '2023-10-01T10:00:00.000Z', weight: 75.0 },
    { id: '2', date: '2023-10-02T10:00:00.000Z', weight: 74.5 },
    { id: '3', date: '2023-10-03T10:00:00.000Z', weight: 74.0 },
  ];

  it('renders correctly with label and records in kg by default', () => {
    render(<WeightChartCard records={mockRecords} label="Weight Progress" data-testid="chart-card" />);

    const card = screen.getByTestId('chart-card');
    expect(card).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Weight Progress' })).toBeInTheDocument();
    expect(screen.getByText('Oct 1, 2023')).toBeInTheDocument();
    expect(screen.getByText('Oct 2, 2023')).toBeInTheDocument();
    expect(screen.getByText('Oct 3, 2023')).toBeInTheDocument();
    expect(screen.getByText('75.0 kg')).toBeInTheDocument();
    expect(screen.getByText('74.5 kg')).toBeInTheDocument();
    expect(screen.getByText('74.0 kg')).toBeInTheDocument();
  });

  it('renders correctly with weights converted to lbs when unitPreference is lbs', () => {
    render(<WeightChartCard records={mockRecords} label="Weight Progress" unitPreference="lbs" data-testid="chart-card" />);

    const expectedLbs1 = convertKgToLbs(75.0).toFixed(1);
    const expectedLbs2 = convertKgToLbs(74.5).toFixed(1);
    const expectedLbs3 = convertKgToLbs(74.0).toFixed(1);

    expect(screen.getByText(`${expectedLbs1} lbs`)).toBeInTheDocument();
    expect(screen.getByText(`${expectedLbs2} lbs`)).toBeInTheDocument();
    expect(screen.getByText(`${expectedLbs3} lbs`)).toBeInTheDocument();
    expect(screen.queryByText(/kg/i)).not.toBeInTheDocument();
  });

  it('renders empty state message when records array is empty', () => {
    render(<WeightChartCard records={[]} label="Weight Progress" data-testid="chart-card" />);

    expect(screen.getByRole('heading', { name: 'Weight Progress' })).toBeInTheDocument();
    expect(screen.getByText('No records to display.')).toBeInTheDocument();
  });

  it('applies custom class names and forwards refs correctly', () => {
    const ref = React.createRef<HTMLDivElement>();
    render(
      <WeightChartCard
        records={mockRecords}
        label="Weight Progress"
        className="custom-chart-class"
        ref={ref}
        data-testid="chart-card"
      />
    );

    const card = screen.getByTestId('chart-card');
    expect(card).toHaveClass('custom-chart-class');
    expect(ref.current).toBe(card);
  });

  it('handles invalid dates gracefully', () => {
    const invalidRecords: WeightRecord[] = [
      { id: '1', date: 'invalid-date', weight: 70.0 },
    ];
    render(<WeightChartCard records={invalidRecords} label="Weight Progress" />);

    expect(screen.getByText('Invalid Date')).toBeInTheDocument();
    expect(screen.getByText('70.0 kg')).toBeInTheDocument();
  });
});
