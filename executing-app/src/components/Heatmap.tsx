import type { ActivityDay, DemoState } from '../types';
import { getActivityMap } from '../demo';
import { cn } from './ui';

export function Heatmap({ state, count = 84, onSelect, compact = false }: { state: DemoState; count?: number; onSelect?: (day: ActivityDay) => void; compact?: boolean }) {
  const days = getActivityMap(state, count);
  return <div className={cn('heatmap-wrap', compact && 'heatmap-compact')}>
    <div className="heatmap" role={onSelect ? 'group' : 'img'} aria-label={`Activity heatmap for the last ${count} days`}>
      {days.map((day) => {
        const content = <span className={cn('heat-cell', `heat-${day.level}`)} title={`${day.date}: ${day.count} activities`} />;
        return onSelect ? <button type="button" key={day.date} className="heat-button" aria-label={`${day.date}: ${day.count} activities`} onClick={() => onSelect(day)}>{content}</button> : <span key={day.date}>{content}</span>;
      })}
    </div>
    <div className="heatmap-legend"><span>Less</span>{[0, 1, 2, 3, 4].map((level) => <span key={level} className={cn('heat-cell', `heat-${level}`)} />)}<span>More</span></div>
  </div>;
}
