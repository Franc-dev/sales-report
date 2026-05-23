"use client";

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell } from "recharts";

interface RepDashboardChartsProps {
  data: {
    name: string;
    actual: number;
    target: number;
  }[];
}

export function RepDashboardCharts({ data }: RepDashboardChartsProps) {
  return (
    <div className="border border-border bg-card p-6">
      <h2 className="text-xs font-medium uppercase text-muted-foreground mb-4">Performance vs Target</h2>
      <div className="h-[250px] w-full">
        {data.length === 0 || data.every(d => d.target === 0 && d.actual === 0) ? (
          <div className="h-full flex items-center justify-center text-muted-foreground text-sm">No data to display</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e5e5" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(value: unknown, name: unknown) => [
                  typeof value === "number" ? value.toLocaleString() : String(value),
                  name === "actual" ? "Actual" : "Target"
                ]}
                labelStyle={{ color: '#000' }}
                contentStyle={{ borderRadius: '8px', border: '1px solid #e5e5e5' }}
              />
              <Legend 
                formatter={(value) => <span className="text-xs">{value === "actual" ? "Actual" : "Target"}</span>}
                wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} 
              />
              <Bar dataKey="actual" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="target" fill="#94a3b8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
