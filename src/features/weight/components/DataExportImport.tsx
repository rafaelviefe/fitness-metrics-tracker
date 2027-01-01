import * as React from 'react';
import { useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/utils';
import { WeightRecord } from '../types';
import { exportWeightDataToString } from '../utils/export-utils';
import { importWeightDataFromString } from '../utils/import-utils';

interface DataExportImportProps extends React.HTMLAttributes<HTMLDivElement> {
  records: WeightRecord[];
  onImportSuccess: (importedRecords: WeightRecord[]) => void;
}

export const DataExportImport = React.forwardRef<HTMLDivElement, DataExportImportProps>(
  ({ records, onImportSuccess, className, ...props }, ref) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
    const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

    const handleExport = () => {
      try {
        const jsonString = exportWeightDataToString(records);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `fitness-metrics-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setErrorMessage(null);
        setSuccessMessage('Data exported successfully!');
      } catch (error) {
        console.error('Failed to export weight data:', error);
        setErrorMessage('Failed to export data. Please try again.');
        setSuccessMessage(null);
      }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const content = event.target?.result as string;
          const parsedRecords = importWeightDataFromString(content);
          onImportSuccess(parsedRecords);
          setErrorMessage(null);
          setSuccessMessage(`Successfully imported ${parsedRecords.length} records!`);
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
        } catch (error) {
          console.error('Failed to parse imported file:', error);
          setErrorMessage('Invalid backup file format. Please ensure it is a valid JSON export.');
          setSuccessMessage(null);
        }
      };
      reader.onerror = () => {
        setErrorMessage('Failed to read the selected file.');
        setSuccessMessage(null);
      };
      reader.readAsText(file);
    };

    const triggerFileUpload = () => {
      fileInputRef.current?.click();
    };

    return (
      <Card ref={ref} className={cn('flex flex-col space-y-4', className)} {...props}>
        <h3 className="text-lg font-semibold text-neutral-800 dark:text-neutral-100">Data Backup & Restore</h3>
        <div className="flex flex-wrap gap-4 items-center">
          <Button variant="outline" onClick={handleExport}>
            Export Backup
          </Button>
          <div className="flex items-center gap-2">
            <Input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleFileChange}
              aria-label="Import weight backup file"
            />
            <Button variant="outline" onClick={triggerFileUpload}>
              Import Backup
            </Button>
          </div>
        </div>
        {errorMessage && (
          <p className="text-red-500 text-sm" role="alert">
            {errorMessage}
          </p>
        )}
        {successMessage && (
          <p className="text-green-600 text-sm" role="status">
            {successMessage}
          </p>
        )}
      </Card>
    );
  }
);

DataExportImport.displayName = 'DataExportImport';
