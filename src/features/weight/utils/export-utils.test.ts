import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { exportWeightData } from './export-utils';
import { WeightRecord } from '../types';

describe('exportWeightData', () => {
  let createObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let revokeObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let createElementSpy: ReturnType<typeof vi.spyOn>;
  let appendChildSpy: ReturnType<typeof vi.spyOn>;
  let removeChildSpy: ReturnType<typeof vi.spyOn>;
  let clickSpy: ReturnType<typeof vi.fn>;

  const mockRecords: WeightRecord[] = [
    { id: '1', date: '2023-10-01T10:00:00.000Z', weight: 75.0 },
    { id: '2', date: '2023-10-02T10:00:00.000Z', weight: 74.5 },
  ];

  beforeEach(() => {
    clickSpy = vi.fn();
    const mockAnchor = {
      click: clickSpy,
      style: {},
      setAttribute: vi.fn(),
    } as unknown as HTMLElement;

    createElementSpy = vi.spyOn(document, 'createElement').mockReturnValue(mockAnchor);
    appendChildSpy = vi.spyOn(document.body, 'appendChild').mockReturnValue(mockAnchor);
    removeChildSpy = vi.spyOn(document.body, 'removeChild').mockReturnValue(mockAnchor);

    createObjectURLSpy = vi.spyOn(window.URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    revokeObjectURLSpy = vi.spyOn(window.URL, 'revokeObjectURL').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create a valid JSON blob and trigger download', () => {
    exportWeightData(mockRecords);

    expect(createElementSpy).toHaveBeenCalledWith('a');
    expect(createObjectURLSpy).toHaveBeenCalledTimes(1);

    // Verify blob content structure
    const blobArg = createObjectURLSpy.mock.calls[0][0] as Blob;
    expect(blobArg).toBeInstanceOf(Blob);
    expect(blobArg.type).toBe('application/json');

    expect(appendChildSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(removeChildSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-url');
  });
});
