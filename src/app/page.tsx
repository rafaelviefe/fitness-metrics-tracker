'use client';

import { WeightRepository } from '@/features/weight/repositories/weight.repository';
import { LocalStorageAdapter } from '@/core/storage/local-storage.adapter';
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { WeightRecord } from '@/features/weight/types';
import { WeightRecordCard } from '@/features/weight/components/WeightRecordCard';
import { AddWeightForm } from '@/features/weight/components/AddWeightForm';
import { EditWeightForm } from '@/features/weight/components/EditWeightForm';
import { WeightStatisticsCard } from '@/features/weight/components/WeightStatisticsCard';
import { WeightChartCard } from '@/features/weight/components/WeightChartCard';
import { Button } from '@/components/ui/Button';
import { WeightStatistics, refreshWeightStatistics } from '@/features/weight/utils/weight-utils';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { WeightTargetForm } from '@/features/weight/components/WeightTargetForm';

const UNIT_PREFERENCE_KEY = 'unitPreference';
const DISPLAY_TIME_PREFERENCE_KEY = 'displayTimePreference';
const SORT_ORDER_PREFERENCE_KEY = 'sortOrderPreference';
const SHOW_ADD_FORM_PREFERENCE_KEY = 'showAddFormPreference';
const SHOW_TARGET_FORM_PREFERENCE_KEY = 'showTargetFormPreference';

type SortOrder = 'date_desc' | 'date_asc' | 'weight_desc' | 'weight_asc';

export default function Home() {
  const localStorageAdapter = useMemo(() => {
    if (typeof window !== 'undefined') {
      return new LocalStorageAdapter();
    }
    return null;
  }, []);

  const [weightRecords, setWeightRecords] = useState<WeightRecord[]>([]);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [addFormSubmissionError, setAddFormSubmissionError] = useState<string | null>(null);

  const [displayUnit, setDisplayUnit] = useState<'kg' | 'lbs'>(() => {
    if (localStorageAdapter) {
      const storedUnit = localStorageAdapter.getItem<'kg' | 'lbs'>(UNIT_PREFERENCE_KEY);
      return storedUnit || 'kg';
    }
    return 'kg';
  });
  const [displayTime, setDisplayTime] = useState<boolean>(() => {
    if (localStorageAdapter) {
      const storedDisplayTime = localStorageAdapter.getItem<string>(DISPLAY_TIME_PREFERENCE_KEY);
      return storedDisplayTime === 'true';
    }
    return false;
  });
  const [weightStatistics, setWeightStatistics] = useState<WeightStatistics> ({
    latest: null,
    highest: null,
    lowest: null,
    oldest: null,
    average: null,
  });

  const [sortOrder, setSortOrder] = useState<SortOrder>(() => {
    if (localStorageAdapter) {
      const storedSortOrder = localStorageAdapter.getItem<SortOrder>(SORT_ORDER_PREFERENCE_KEY);
      const validSortOrders: SortOrder[] = ['date_desc', 'date_asc', 'weight_desc', 'weight_asc'];
      if (storedSortOrder && validSortOrders.includes(storedSortOrder)) {
        return storedSortOrder;
      }
    }
    return 'date_desc';
  });

  const [showAddForm, setShowAddForm] = useState<boolean>(() => {
    if (localStorageAdapter) {
      const storedShowAddForm = localStorageAdapter.getItem<string>(SHOW_ADD_FORM_PREFERENCE_KEY);
      return storedShowAddForm === 'false' ? false : true;
    }
    return true;
  });

  const [showTargetForm, setShowTargetForm] = useState<boolean>(() => {
    if (localStorageAdapter) {
      const storedShowTargetForm = localStorageAdapter.getItem<string>(SHOW_TARGET_FORM_PREFERENCE_KEY);
      return storedShowTargetForm === 'true';
    }
    return false;
  });

  const [targetWeight, setTargetWeight] = useState<number | null>(null);

  const weightRepositoryRef = useRef<WeightRepository | null>(null);

  const updateAllStatistics = useCallback(() => {
    if (weightRepositoryRef.current) {
      const newStatistics = refreshWeightStatistics(weightRepositoryRef.current);
      setWeightStatistics(newStatistics);
    }
  }, []);

  useEffect(() => {
    if (!weightRepositoryRef.current && localStorageAdapter) {
      weightRepositoryRef.current = new WeightRepository(localStorageAdapter);
      const repository = weightRepositoryRef.current;

      const initialRecords = repository.getWeightRecords();
      setWeightRecords(initialRecords);

      updateAllStatistics();

      const initialTargetWeight = repository.getTargetWeight();
      setTargetWeight(initialTargetWeight);
    }
  }, [localStorageAdapter, updateAllStatistics]);

  useEffect(() => {
    if (localStorageAdapter) {
      localStorageAdapter.setItem(UNIT_PREFERENCE_KEY, displayUnit);
    }
  }, [displayUnit, localStorageAdapter]);

  useEffect(() => {
    if (localStorageAdapter) {
      localStorageAdapter.setItem(DISPLAY_TIME_PREFERENCE_KEY, displayTime.toString());
    }
  }, [displayTime, localStorageAdapter]);

  useEffect(() => {
    if (localStorageAdapter) {
      localStorageAdapter.setItem(SORT_ORDER_PREFERENCE_KEY, sortOrder);
    }
  }, [sortOrder, localStorageAdapter]);

  useEffect(() => {
    if (localStorageAdapter) {
      localStorageAdapter.setItem(SHOW_ADD_FORM_PREFERENCE_KEY, showAddForm.toString());
    }
  }, [showAddForm, localStorageAdapter]);

  useEffect(() => {
    if (localStorageAdapter) {
      localStorageAdapter.setItem(SHOW_TARGET_FORM_PREFERENCE_KEY, showTargetForm.toString());
    }
  }, [showTargetForm, localStorageAdapter]);

  useEffect(() => {
    if (weightRepositoryRef.current) {
      weightRepositoryRef.current.setTargetWeight(targetWeight);
    }
  }, [targetWeight]);

  const handleAddWeight = (weight: number, date: string) => {
    setAddFormSubmissionError(null);
    if (weightRepositoryRef.current) {
      const repository = weightRepositoryRef.current;
      const newRecord = repository.addWeightRecord(weight, date);
      if (newRecord) {
        setWeightRecords((prevRecords) => [...prevRecords, newRecord]);
        updateAllStatistics();
      } else {
        setAddFormSubmissionError('Failed to add weight record. Please try again.');
      }
    }
  };

  const handleAddFormSuccess = useCallback(() => {
    setAddFormSubmissionError(null);
  }, []);

  const handleDeleteWeight = (id: string) => {
    if (weightRepositoryRef.current) {
      const repository = weightRepositoryRef.current;
      const isDeleted = repository.deleteWeightRecord(id);
      if (isDeleted) {
        setWeightRecords((prevRecords) => {
          const updatedRecords = prevRecords.filter((record) => record.id !== id);
          updateAllStatistics();
          return updatedRecords;
        });
      }
    }
  };

  const handleEditWeight = (id: string) => {
    setEditingRecordId(id);
  };

  const handleSaveEditedWeight = (updatedRecord: WeightRecord) => {
    if (weightRepositoryRef.current) {
      const repository = weightRepositoryRef.current;
      const result = repository.updateWeightRecord(updatedRecord);
      if (result) {
        setWeightRecords((prevRecords) => {
          const updatedRecords = prevRecords.map((record) =>
            record.id === updatedRecord.id ? result : record
          );
          updateAllStatistics();
          return updatedRecords;
        });
        setEditingRecordId(null);
      }
    }
  };

  const handleCancelEdit = () => {
    setEditingRecordId(null);
  };

  const handleClearAllRecords = () => {
    if (window.confirm('Are you sure you want to delete ALL weight records? This action cannot be undone.')) {
      if (weightRepositoryRef.current) {
        const repository = weightRepositoryRef.current;
        repository.clearAllWeightRecords();
        setWeightRecords([]);
        setWeightStatistics({
          latest: null,
          highest: null,
          lowest: null,
          oldest: null,
          average: null,
        });
      }
    }
  };

  const handleSaveTargetWeight = useCallback((weight: number | null) => {
    if (weightRepositoryRef.current) {
      const success = weightRepositoryRef.current.setTargetWeight(weight);
      if (success) {
        setTargetWeight(weight);
        setShowTargetForm(false);
      } else {
        console.error('Failed to save target weight due to storage error.');
      }
    }
  }, []);

  const handleCancelTargetWeight = useCallback(() => {
    setShowTargetForm(false);
  }, []);

  const sortedWeightRecords = useMemo(() => {
    const sorted = [...weightRecords].sort((a, b) => {
      let comparison = 0;

      switch (sortOrder) {
        case 'date_desc':
          comparison = new Date(b.date).getTime() - new Date(a.date).getTime();
          if (comparison === 0) {
            comparison = b.id.localeCompare(a.id);
          }
          break;
        case 'date_asc':
          comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
          if (comparison === 0) {
            comparison = a.id.localeCompare(b.id);
          }
          break;
        case 'weight_desc':
          comparison = b.weight - a.weight;
          if (comparison === 0) {
            comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
          }
          break;
        case 'weight_asc':
          comparison = a.weight - b.weight;
          if (comparison === 0) {
            comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
          }
          break;
        default:
          break;
      }
      return comparison;
    });
    return sorted;
  }, [weightRecords, sortOrder]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-[var(--background)] text-[var(--foreground)]">
      <h1 className="text-4xl font-bold tracking-tight text-[var(--foreground)] mb-4">
        Fitness Metrics Tracker
      </h1>
      <p className="text-neutral-500">
        System Status: <span className="text-green-600 font-semibold">Online</span>
      </p>

      <section className="mt-8 max-w-md w-full">
        <div className="flex justify-end mb-4 gap-2">
          <Button onClick={() => {
            if (showAddForm) {
              setAddFormSubmissionError(null);
            }
            setShowAddForm(!showAddForm);
          }} variant="outline" size="sm" aria-expanded={showAddForm} aria-controls="add-weight-form">
            {showAddForm ? 'Hide Add Form' : 'Show Add Form'}
          </Button>
          <Button onClick={() => setShowTargetForm(!showTargetForm)} variant="outline" size="sm" aria-expanded={showTargetForm} aria-controls="target-weight-form">
            {showTargetForm ? 'Hide Target Form' : 'Set Target Weight'}
          </Button>
        </div>
        {showAddForm && (
          <AddWeightForm
            className="mb-6"
            onWeightAdded={handleAddWeight}
            unitPreference={displayUnit}
            submissionError={addFormSubmissionError}
            onSuccess={handleAddFormSuccess}
            formId="add-weight-form"
          />
        )}

        {showTargetForm && (
          <WeightTargetForm
            className="mb-6"
            initialTargetWeight={targetWeight}
            onSave={handleSaveTargetWeight}
            onCancel={handleCancelTargetWeight}
            unitPreference={displayUnit}
            formId="target-weight-form"
          />
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <WeightStatisticsCard record={weightStatistics.latest} label="Latest Weight" unitPreference={displayUnit} displayTime={displayTime} />
          <WeightStatisticsCard record={weightStatistics.highest} label="Highest Weight" unitPreference={displayUnit} displayTime={displayTime} />
          <WeightStatisticsCard record={weightStatistics.lowest} label="Lowest Weight" unitPreference={displayUnit} displayTime={displayTime} />
          <WeightStatisticsCard record={weightStatistics.oldest} label="Oldest Weight" unitPreference={displayUnit} displayTime={displayTime} />
          <WeightStatisticsCard
            label="Average Weight"
            unitPreference={displayUnit}
            averageValue={weightStatistics.average}
          />
          <WeightStatisticsCard
            label="Target Weight"
            unitPreference={displayUnit}
            targetValue={targetWeight}
          />
        </div>

        <div className="mb-6">
          <WeightChartCard
            records={weightRecords}
            label="Weight Progress"
            unitPreference={displayUnit}
          />
        </div>

        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-semibold text-[var(--foreground)]">Your Weight Records</h2>
          <div className="flex items-center gap-4">
            <span id="unit-preference-label" className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Unit:</span>
            <ToggleGroup
              type="single"
              value={displayUnit}
              onValueChange={(value) => setDisplayUnit(value as 'kg' | 'lbs')}
              aria-labelledby="unit-preference-label"
            >
              <ToggleGroupItem value="kg">kg</ToggleGroupItem>
              <ToggleGroupItem value="lbs">lbs</ToggleGroupItem>
            </ToggleGroup>

            <span id="display-time-label" className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Display:</span>
            <ToggleGroup
              type="single"
              value={displayTime.toString()}
              onValueChange={(value) => setDisplayTime(value === 'true')}
              aria-labelledby="display-time-label"
            >
              <ToggleGroupItem value="true">Date & Time</ToggleGroupItem>
              <ToggleGroupItem value="false">Date Only</ToggleGroupItem>
            </ToggleGroup>
          </div>
          <Button variant="destructive" size="sm" onClick={handleClearAllRecords}>
            Clear All Records
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          <span id="sort-order-label" className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Sort by:</span>
          <ToggleGroup
            type="single"
            value={sortOrder}
            onValueChange={(value) => setSortOrder(value as SortOrder)}
            aria-labelledby="sort-order-label"
          >
            <ToggleGroupItem value="date_desc" size="sm" aria-label="Sort by date, newest first">Date (Newest)</ToggleGroupItem>
            <ToggleGroupItem value="date_asc" size="sm" aria-label="Sort by date, oldest first">Date (Oldest)</ToggleGroupItem>
            <ToggleGroupItem value="weight_desc" size="sm" aria-label="Sort by weight, highest first">Weight (Highest)</ToggleGroupItem>
            <ToggleGroupItem value="weight_asc" size="sm" aria-label="Sort by weight, lowest first">Weight (Lowest)</ToggleGroupItem>
          </ToggleGroup>
        </div>

        {weightRecords.length === 0 ? (
          <p className="text-neutral-500">No weight records found. Add some!</p>
        ) : (
          <ul className="space-y-3">
            {sortedWeightRecords.map((record) => (
              <li key={record.id}>
                {editingRecordId === record.id ? (
                  <EditWeightForm
                    record={record}
                    onSave={handleSaveEditedWeight}
                    onCancel={handleCancelEdit}
                    unitPreference={displayUnit}
                  />
                ) : (
                  <WeightRecordCard
                    record={record}
                    onDelete={handleDeleteWeight}
                    onEdit={(recordToEdit) => handleEditWeight(recordToEdit.id)}
                    unitPreference={displayUnit}
                    displayTime={displayTime}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
