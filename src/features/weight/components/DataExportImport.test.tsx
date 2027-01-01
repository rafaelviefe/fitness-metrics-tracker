import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import * as React from 'react';
import { DataExportImport } from './DataExportImport';
import { WeightRecord } from '../types';

describe('DataExportImport', () => {
  const mockRecords: WeightRecord[] = [
    { id: '1', date: '2023-10-01T10:00:00.000Z', weight: 75.0 },
    { id: '2', date: '2023-10-02T10:00:00.000Z', weight: 74.5 },
  ];
  let mockOnImportSuccess: ReturnType<typeof vi.fn>;
  let createObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let revokeObjectURLSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    mockOnImportSuccess = vi.fn();
    createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-url');
    revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders export and import buttons correctly', () => {
    render(<DataExportImport records={mockRecords} onImportSuccess={mockOnImportSuccess} />);

    expect(screen.getByRole('heading', { name: 'Data Backup & Restore' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export Backup' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Import Backup' })).toBeInTheDocument();
  });

  it('triggers file download when Export Backup is clicked', () => {
    render(<DataExportImport records={mockRecords} onImportSuccess={mockOnImportSuccess} />);

    const exportButton = screen.getByRole('button', { name: 'Export Backup' });
    fireEvent.click(exportButton);

    expect(createObjectURLSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Data exported successfully!')).toBeInTheDocument();
  });

  it('handles file upload and triggers import successfully', async () => {
    render(<DataExportImport records={mockRecords} onImportSuccess={mockOnImportSuccess} />);

    const fileInput = screen.getByLabelText('Import weight backup file') as HTMLInputElement;
    const fileContent = JSON.stringify(mockRecords);
    const file = new File([fileContent], 'backup.json', { type: 'application/json' });

    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(mockOnImportSuccess).toHaveBeenCalledTimes(1);
      expect(mockOnImportSuccess).toHaveBeenCalledWith(mockRecords);
      expect(screen.getByText('Successfully imported 2 records!')).toBeInTheDocument();
    });
  });

  it('displays error message when importing invalid JSON file', async () => {
    render(<DataExportImport records={mockRecords} onImportSuccess={mockOnImportSuccess} />);

    const fileInput = screen.getByLabelText('Import weight backup file') as HTMLInputElement;
    const file = new File(['invalid json content'], 'backup.json', { type: 'application/json' });

    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(mockOnImportSuccess).not.toHaveBeenCalled();
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid backup file format. Please ensure it is a valid JSON export.');
    });
  });

  it('forwards refs and custom class names correctly', () => {
    const ref = React.createRef<HTMLDivElement>();
    render(<DataExportImport records={mockRecords} onImportSuccess={mockOnImportSuccess} className="custom-class" ref={ref} data-testid="backup-card" />);

    const card = screen.getByTestId('backup-card');
    expect(card).toHaveClass('custom-class');
    expect(ref.current).toBe(card);
  });
});
