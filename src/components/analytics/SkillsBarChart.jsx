import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AXIS_PROPS, CHART_COLORS, tooltipStyle } from './chartTheme';

export default function SkillsBarChart({ data = [], height = 260, layout = 'horizontal' }) {
  const vertical = layout === 'vertical';

  return (
    <div className="w-full text-muted" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout={layout}
          margin={{ top: 8, right: 12, left: vertical ? 8 : -20, bottom: 0 }}
          barSize={vertical ? 14 : 26}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.16} vertical={vertical} horizontal={!vertical} />
          {vertical ? (
            <>
              <XAxis type="number" domain={[0, 100]} {...AXIS_PROPS} />
              <YAxis type="category" dataKey="skill" width={110} {...AXIS_PROPS} />
            </>
          ) : (
            <>
              <XAxis dataKey="skill" {...AXIS_PROPS} interval={0} height={40} />
              <YAxis domain={[0, 100]} width={44} {...AXIS_PROPS} />
            </>
          )}
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(16, 185, 129,0.06)' }} formatter={(value) => [`${value}/100`, 'Score']} />
          <Bar dataKey="score" fill={CHART_COLORS.primary} radius={vertical ? [0, 6, 6, 0] : [6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
