import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AXIS_PROPS, CHART_COLORS, tooltipStyle } from './chartTheme';

export default function WeeklyActivityChart({ data = [], height = 240 }) {
  return (
    <div className="w-full text-muted" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }} barSize={22}>
          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.16} vertical={false} />
          <XAxis dataKey="day" {...AXIS_PROPS} />
          <YAxis allowDecimals={false} width={40} {...AXIS_PROPS} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(16, 185, 129,0.06)' }} formatter={(value) => [`${value}`, 'Interviews']} />
          <Bar dataKey="interviews" fill={CHART_COLORS.secondary} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
