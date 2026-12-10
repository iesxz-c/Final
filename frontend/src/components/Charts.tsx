'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const ORANGE = '#ff7a18';
const GREY = '#525252';
const LIGHT = '#d4d4d4';
const GREEN = '#34d399';

type Row = Record<string, string | number>;

function AxisTick(props: { x?: number; y?: number; payload?: { value: string } }) {
  const { x = 0, y = 0, payload } = props;
  return (
    <text x={x} y={y} dy={14} textAnchor="middle" fill="#a3a3a3" fontSize={11}>
      {payload?.value ?? ''}
    </text>
  );
}

export function SimpleBars({
  data,
  dataKey,
  name,
  color = ORANGE,
  height = 260,
  unit = '',
}: {
  data: Row[];
  dataKey: string;
  name: string;
  color?: string;
  height?: number;
  unit?: string;
}) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
          <CartesianGrid stroke="#262626" vertical={false} />
          <XAxis dataKey="name" tick={<AxisTick />} axisLine={{ stroke: '#333' }} tickLine={false} interval={0} />
          <YAxis tick={{ fill: '#a3a3a3', fontSize: 11 }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: '#ffffff10' }}
            contentStyle={{ background: '#141414', border: '1px solid #2a2a2a', borderRadius: 10, color: '#fff' }}
            formatter={(v: unknown) => [`${Number(v)}${unit}`, name]}
          />
          <Bar dataKey={dataKey} name={name} radius={[6, 6, 0, 0]}>
            {data.map((row, i) => (
              <Cell key={i} fill={typeof row[dataKey] === 'number' && Number(row[dataKey]) === 0 ? '#333' : color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RetrievalBars({ data }: { data: Row[] }) {
  return (
    <div style={{ width: '100%', height: 300 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
          <CartesianGrid stroke="#262626" vertical={false} />
          <XAxis dataKey="metric" tick={<AxisTick />} axisLine={{ stroke: '#333' }} tickLine={false} />
          <YAxis domain={[0, 1]} tick={{ fill: '#a3a3a3', fontSize: 11 }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: '#ffffff10' }}
            contentStyle={{ background: '#141414', border: '1px solid #2a2a2a', borderRadius: 10, color: '#fff' }}
            formatter={(v: unknown, n: unknown) => [Number(v).toFixed(4), String(n)]}
          />
          <Legend wrapperStyle={{ color: '#d4d4d4', fontSize: 12 }} />
          <Bar dataKey="Lexical" fill={GREY} radius={[6, 6, 0, 0]} />
          <Bar dataKey="Dense" fill={LIGHT} radius={[6, 6, 0, 0]} />
          <Bar dataKey="Hybrid" fill={ORANGE} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function GradeBars({ data }: { data: Row[] }) {
  return (
    <div style={{ width: '100%', height: 270 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 16, bottom: 4, left: 8 }}>
          <CartesianGrid stroke="#262626" horizontal={false} />
          <XAxis type="number" domain={[0, 46]} tick={{ fill: '#a3a3a3', fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="name" width={120} tick={{ fill: '#d4d4d4', fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: '#ffffff10' }}
            contentStyle={{ background: '#141414', border: '1px solid #2a2a2a', borderRadius: 10, color: '#fff' }}
          />
          <Legend wrapperStyle={{ color: '#d4d4d4', fontSize: 12 }} />
          <Bar dataKey="Supported" stackId="g" fill={ORANGE} radius={[0, 0, 0, 0]} />
          <Bar dataKey="Partial" stackId="g" fill="#facc15" radius={[0, 0, 0, 0]} />
          <Bar dataKey="Unsupported" stackId="g" fill={GREEN} radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
