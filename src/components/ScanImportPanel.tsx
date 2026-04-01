import { useState } from 'react';
import { ScanBoundingBox, ScanAxis, calibrate } from '@/utils/scanUtils';
import { Button } from '@/components/ui/button';

interface ScanImportPanelProps {
  rawBoundingBox: ScanBoundingBox;
  onCalibrated: (calibratedBbox: ScanBoundingBox) => void;
  onCancel: () => void;
}

const AXIS_LABELS: Record<ScanAxis, string> = {
  x: 'X (Width)',
  y: 'Y (Depth)',
  z: 'Z (Height)',
};

export function ScanImportPanel({
  rawBoundingBox,
  onCalibrated,
  onCancel,
}: ScanImportPanelProps) {
  const [axis, setAxis] = useState<ScanAxis>('x');
  const [measurement, setMeasurement] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleApply = () => {
    const mm = parseFloat(measurement);
    if (!measurement || isNaN(mm) || mm <= 0) {
      setError('Please enter a measurement greater than 0');
      return;
    }
    try {
      const calibrated = calibrate(rawBoundingBox, axis, mm);
      onCalibrated(calibrated);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Calibration failed');
    }
  };

  return (
    <div className="rounded-xl border border-[#C77DFF]/30 bg-adam-neutral-900 p-4 shadow-lg">
      <p className="mb-1 text-xs font-semibold text-adam-text-primary">
        Scale Calibration
      </p>
      <p className="mb-3 text-xs text-adam-text-secondary">
        Select an axis and enter one real-world measurement to convert the scan
        to mm.
      </p>

      {/* Axis selector */}
      <div className="mb-3 flex gap-2">
        {(['x', 'y', 'z'] as ScanAxis[]).map((a) => (
          <button
            key={a}
            onClick={() => setAxis(a)}
            className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
              axis === a
                ? 'bg-[#C77DFF]/20 text-[#C77DFF]'
                : 'text-adam-text-secondary hover:text-adam-text-primary'
            }`}
          >
            {AXIS_LABELS[a]}
          </button>
        ))}
      </div>

      {/* Measurement input */}
      <div className="mb-1 flex items-center gap-2">
        <input
          type="number"
          min="0.001"
          step="1"
          value={measurement}
          onChange={(e) => {
            setMeasurement(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => e.key === 'Enter' && handleApply()}
          placeholder="e.g. 4000"
          className="flex-1 rounded-md border border-adam-neutral-700 bg-adam-neutral-950 px-3 py-1.5 text-xs text-adam-text-primary placeholder:text-adam-text-secondary focus:border-[#C77DFF] focus:outline-none"
        />
        <span className="text-xs text-adam-text-secondary">mm</span>
      </div>

      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}

      <div className="mt-3 flex gap-2">
        <Button
          size="sm"
          className="flex-1 bg-[#C77DFF] text-xs text-white hover:bg-[#B56DEF]"
          onClick={handleApply}
        >
          Apply Calibration
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="border-adam-neutral-700 text-xs"
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
