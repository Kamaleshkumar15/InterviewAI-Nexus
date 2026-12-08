import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AXIS_PROPS, CHART_COLORS, tooltipStyle } from './chartTheme';

export default function ScoreTrendChart({ data = [], height = 260 }) {
  return (
    <div className="h-[260px] w-full text-muted" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.16} vertical={false} />
          <XAxis dataKey="label" {...AXIS_PROPS} />
          <YAxis domain={[0, 100]} {...AXIS_PROPS} width={44} />
          <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value}/100`, 'Score']} />
          <Line
            type="monotone"
            dataKey="score"
            stroke={CHART_COLORS.primary}
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: '#fff', stroke: CHART_COLORS.primary, strokeWidth: 2 }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
