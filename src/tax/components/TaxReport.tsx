import React, { useState } from 'react';
import type { TaxScenarioResult, TaxMemory } from '../types';

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
const formatNumber = (n: number, dec = 2) =>
  new Intl.NumberFormat('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(n);

function detalhamentoTabela(obj: Record<string, unknown>, prefix = ''): string {
  let mem = 'Item'.padEnd(40) + 'Valor (R$)'.padStart(18) + '\n';
  mem += '--------------------------------------------------------------\n';
  const walk = (p: string, o: Record<string, unknown>) => {
    Object.entries(o).forEach(([k, v]) => {
      if (typeof v === 'number') {
        mem += `${(p ? p + ' - ' : '') + k}`.padEnd(40) + `${formatNumber(v)}`.padStart(18) + '\n';
      } else if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
        mem += `${(p ? p + ' - ' : '') + k}\n`;
        walk('  ' + (p ? p + ' - ' : ''), v as Record<string, unknown>);
      }
    });
  };
  walk(prefix, obj);
  return mem;
}

interface TaxReportProps {
  output: TaxScenarioResult;
  memoria: TaxMemory;
  bestScenarioName: string | null;
  receitaTotal: number;
}

export function TaxReport({
  output,
  memoria,
  bestScenarioName,
  receitaTotal,
}: TaxReportProps) {
  const [openDetails, setOpenDetails] = useState<Set<number>>(new Set());

  const toggleDetails = (index: number) => {
    setOpenDetails((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const entries = Object.entries(output.resultado);
  const receitaBase = memoria.entradas?.receita_base != null ? parseFloat(String(memoria.entradas.receita_base)) : receitaTotal;

  return (
    <div className="report-section bg-slate-50 p-6 rounded-lg space-y-4">
      <h2 className="text-xl font-bold text-slate-800 mb-4">Relatório Analítico</h2>
      {entries.map(([key, value], index) => {
        const aliq = receitaBase > 0 ? (value / receitaBase) * 100 : 0;
        const det = memoria.memoriaDetalhes?.[key]?.detalhamento;
        const entradasDet = memoria.memoriaDetalhes?.[key]?.entradas ?? memoria.entradas;
        const detailContent =
          det != null
            ? detalhamentoTabela({
                Entradas: entradasDet as Record<string, unknown>,
                Detalhamento: det as unknown as Record<string, unknown>,
              })
            : 'N/A';

        return (
          <div key={key} className="border-b border-slate-200 pb-4 last:border-0">
            <div className="flex justify-between items-center">
              <h4 className="text-base font-semibold text-indigo-900">{key}</h4>
              <button
                type="button"
                onClick={() => toggleDetails(index)}
                className="text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-full transition-colors"
              >
                {openDetails.has(index) ? 'Ocultar Detalhes' : 'Ver Detalhes'}
              </button>
            </div>
            <p className="text-slate-600 mt-1 text-sm">
              Imposto total: <span className="font-semibold text-indigo-700">{formatCurrency(value)}</span>
              {' • '}
              Alíquota efetiva: <span className="font-semibold text-indigo-700">{formatNumber(aliq)}%</span>
            </p>
            {openDetails.has(index) && (
              <div className="mt-3 p-3 bg-slate-100 border border-slate-200 rounded-lg font-mono text-xs whitespace-pre-wrap overflow-x-auto">
                <pre>{detailContent}</pre>
              </div>
            )}
          </div>
        );
      })}

      {bestScenarioName && (
        <div className="mt-8 pt-6 border-t-2 border-indigo-200 bg-indigo-50 p-6 rounded-lg">
          <h4 className="text-indigo-800 text-lg font-semibold">Recomendação</h4>
          <p className="text-slate-700 mt-1">
            Cenário mais vantajoso: <span className="font-bold text-indigo-700">{bestScenarioName}</span>
            {' → '}
            <span className="font-bold text-indigo-700">
              {formatCurrency(output.resultado[bestScenarioName] ?? 0)}
            </span>
            .
          </p>
        </div>
      )}
    </div>
  );
}
