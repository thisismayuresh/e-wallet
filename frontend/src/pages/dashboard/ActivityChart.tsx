import { format, parseISO } from 'date-fns';
import type { Analytics } from '@/types/api';

interface ActivityChartProps {
  analytics: Analytics;
}

export function ActivityChart({ analytics }: ActivityChartProps) {
  const peakValue = Math.max(
    ...analytics.daily.flatMap((day) => [
      Number.parseFloat(day.moneyIn),
      Number.parseFloat(day.moneyOut),
    ]),
    0,
  );

  return (
    <div className="activity-chart">
      <div className="activity-chart__plot">
        {analytics.daily.map((day) => {
          const moneyIn = Number.parseFloat(day.moneyIn);
          const moneyOut = Number.parseFloat(day.moneyOut);
          const inHeight =
            peakValue === 0 ? 3 : Math.max((moneyIn / peakValue) * 100, 3);
          const outHeight =
            peakValue === 0
              ? 3
              : Math.max((moneyOut / peakValue) * 100, 3);

          return (
            <div className="activity-chart__day" key={day.date}>
              <div className="activity-chart__bars">
                <span
                  className="activity-chart__bar activity-chart__bar--in"
                  style={{ height: `${inHeight}%` }}
                  title={`Money in: ${day.moneyIn}`}
                />
                <span
                  className="activity-chart__bar activity-chart__bar--out"
                  style={{ height: `${outHeight}%` }}
                  title={`Money out: ${day.moneyOut}`}
                />
              </div>
              <span className="activity-chart__label">
                {format(parseISO(day.date), 'EEE')}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
