'use client';

import type { WeeklyMetricKey } from '../../lib/weeklyKpi';

type Props = {
  id: string;
  label: string;
  weight: number;
  score: number | null;
  index: number;
  field: WeeklyMetricKey;
  onScore: (field: WeeklyMetricKey, score: number) => void;
  disabled?: boolean;
};

/** One KPI: name, weight and five tap-to-rate buttons (1 to 5). */
export default function MobileKpiRating({ id, label, weight, score, index, field, onScore, disabled = false }: Props) {
  return (
    <fieldset className="op-kpi min-w-0" id={id}>
      <legend className="sr-only">{label}: rate 1 to 5{score == null ? ', not rated yet' : ', currently ' + score}</legend>
      <span className="nm" aria-hidden="true"><i>{index}.</i>{label}<small>{Math.round(weight * 100)}%</small></span>
      <div className="op-r5" role="group" aria-label={label + ' rating'}>
        {[1, 2, 3, 4, 5].map((value) => (
          <button key={value} type="button" aria-label={'Set ' + label + ' to ' + value + ' out of 5'} aria-pressed={score === value}
            disabled={disabled} onClick={() => onScore(field, value)}>{value}</button>
        ))}
      </div>
    </fieldset>
  );
}
