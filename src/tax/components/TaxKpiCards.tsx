import React from 'react';

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

interface TaxKpiCardsProps {
  bestScenarioName: string | null;
  bestValue: number | null;
  worstValue: number | null;
}

export function TaxKpiCards({
  bestScenarioName,
  bestValue,
  worstValue,
}: TaxKpiCardsProps) {
  const bestLabel = bestScenarioName ? bestScenarioName.split(':')[0] : '-';
  const savings =
    bestValue != null && worstValue != null ? worstValue - bestValue : null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
      <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-center">
        <h4 className="text-sm font-medium text-slate-500">Cenário Mais Vantajoso</h4>
        <p id="kpi-best-scenario" className="text-xl font-bold text-indigo-600 mt-1">
          {bestLabel}
        </p>
      </div>
      <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-center">
        <h4 className="text-sm font-medium text-slate-500">Menor Carga Tributária</h4>
        <p id="kpi-lowest-tax" className="text-xl font-bold text-green-600 mt-1">
          {bestValue != null ? formatCurrency(bestValue) : '-'}
        </p>
      </div>
      <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-center">
        <h4 className="text-sm font-medium text-slate-500">Economia Potencial</h4>
        <p id="kpi-savings" className="text-xl font-bold text-amber-600 mt-1">
          {savings != null ? formatCurrency(savings) : '-'}
        </p>
      </div>
    </div>
  );
}
