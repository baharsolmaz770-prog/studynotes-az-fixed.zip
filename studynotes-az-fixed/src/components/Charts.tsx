'use client';
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';

const NAVY = '#0F2A5F';
const SKY = '#38BDF8';
const GREEN = '#16A34A';
const RED = '#DC2626';
const GRAY = '#94A3B8';

export function AnswersPie({ correct, wrong, blank }: { correct: number; wrong: number; blank: number }) {
  const data = [
    { name: 'Düzgün', value: correct, color: GREEN },
    { name: 'Səhv', value: wrong, color: RED },
    { name: 'Boş', value: blank, color: GRAY },
  ].filter((d) => d.value > 0);
  return (
    <div className="h-64">
      <ResponsiveContainer>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2}>
            {data.map((d) => <Cell key={d.name} fill={d.color} />)}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SubjectBars({ data }: { data: { name: string; score: number; max: number }[] }) {
  return (
    <div className="h-64">
      <ResponsiveContainer>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Legend />
          <Bar dataKey="score" name="Toplanan bal" fill={NAVY} radius={[6, 6, 0, 0]} />
          <Bar dataKey="max" name="Maksimum" fill="#D3E8FF" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TopicBars({ data }: { data: { name: string; percent: number }[] }) {
  const height = Math.max(200, data.length * 38);
  return (
    <div style={{ height }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
          <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11 }} />
          <Tooltip formatter={(v) => `${v}%`} />
          <Bar dataKey="percent" name="Uğur faizi" radius={[0, 6, 6, 0]}>
            {data.map((d) => <Cell key={d.name} fill={d.percent >= 75 ? GREEN : d.percent >= 50 ? SKY : RED} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ProgressLine({ data }: { data: { label: string; title: string; percent: number }[] }) {
  return (
    <div className="h-72">
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} />
          <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
          <Tooltip formatter={(v) => `${v}%`} labelFormatter={(_, p) => p?.[0]?.payload?.title ?? ''} />
          <Line type="monotone" dataKey="percent" name="Nəticə" stroke={NAVY} strokeWidth={3} dot={{ r: 4, fill: SKY, stroke: NAVY }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
