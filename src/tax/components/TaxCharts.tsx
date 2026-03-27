import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import type { TaxScenarioResult } from '../types';

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const COLORS = ['#4f46e5', '#34d399', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899'];

interface TaxChartsProps {
  output: TaxScenarioResult;
  bestScenarioName: string | null;
  bestDetails: Record<string, number> | null;
}

export function TaxCharts({
  output,
  bestScenarioName,
  bestDetails,
}: TaxChartsProps) {
  const barData = Object.entries(output.resultado).map(([name, value]) => ({
    name: name.split(':')[0],
    fullName: name,
    value,
    fill: name === bestScenarioName ? 'rgba(34, 197, 94, 0.8)' : 'rgba(99, 102, 241, 0.8)',
  }));

  const pieData =
    bestDetails &&
    Object.entries(bestDetails)
      .filter(([, value]) => value > 0.005)
      .map(([name, value]) => ({ name, value }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <div className="bg-white p-4 rounded-lg shadow border border-slate-200 h-96">
        <h3 className="font-semibold text-slate-700 text-center mb-2">
          Comparativo de Carga Total
        </h3>
        <ResponsiveContainer width="100%" height="90%">
          <BarChart data={barData} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 10, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 10, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => formatCurrency(v)}
            />
            <Tooltip
              formatter={(value: number) => [formatCurrency(value), 'Imposto']}
              labelFormatter={(_, payload) => payload[0]?.payload?.fullName ?? ''}
              contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
            />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {barData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="bg-white p-4 rounded-lg shadow border border-slate-200 h-96">
        <h3 className="font-semibold text-slate-700 text-center mb-2">
          Composição do Cenário Vantajoso
        </h3>
        {pieData && pieData.length > 0 ? (
          <ResponsiveContainer width="100%" height="90%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
                nameKey="name"
              >
                {pieData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) => formatCurrency(value)}
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
              />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-64 text-slate-400 text-sm">
            Nenhum detalhamento disponível
          </div>
        )}
      </div>
    </div>
  );
}
