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
    
    // Verify data points are represented or listed appropriately based on implementation
    expect(screen.getByText('Oct 1, 2023')).toBeInTheDocument();
    expect(screen.getByText('75 kg')).toBeInTheDocument();
    expect(screen.getByText('Oct 3, 2023')).toBeInTheDocument();
    expect(screen.getByText('74 kg')).toBeInTheDocument();
  });

  it('renders weights in lbs when unitPreference is lbs', () => {
    const expectedLbs = convertKgToLbs(75.0).toFixed(1);
    render(<WeightChartCard records={[mockRecords[0]]} label="Weight Progress" unitPreference="lbs" />);

    expect(screen.getByText(`${expectedLbs} lbs`)).toBeInTheDocument();
  });

  it('renders empty state message when records array is empty', () => {
    render(<WeightChartCard records={[]} label="Weight Progress" />);
    expect(screen.getByText('No weight data available for chart.')).toBeInTheDocument();
  });

  it('applies custom class names and forwards refs correctly', () => {
    const ref = React.createRef<HTMLDivElement>();
    render(<WeightChartCard records={mockRecords} label="Weight Progress" className="custom-chart-class" ref={ref} data-testid="chart-card" />);

    const card = screen.getByTestId('chart-card');
    expect(card).toHaveClass('custom-chart-class');
    expect(ref.current).toBe(card);
  });
});
