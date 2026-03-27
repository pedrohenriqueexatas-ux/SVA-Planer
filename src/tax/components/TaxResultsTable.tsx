import React from 'react';
import type { TaxScenarioResult } from '../types';

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
const formatNumber = (n: number, dec = 2) =>
  new Intl.NumberFormat('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(n);

interface TaxResultsTableProps {
  output: TaxScenarioResult;
  bestScenarioName: string | null;
  receitaTotal: number;
}

export function TaxResultsTable({
  output,
  bestScenarioName,
  receitaTotal,
}: TaxResultsTableProps) {
  const entries = Object.entries(output.resultado);
  if (entries.length === 0) return null;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border border-slate-200 rounded-lg border-collapse">
        <thead className="bg-slate-50 border-b border-slate-200">
          <tr>
            <th className="p-3 text-left font-semibold text-slate-700">Cenário</th>
            <th className="p-3 text-right font-semibold text-slate-700">Valor do Imposto (R$)</th>
            <th className="p-3 text-right font-semibold text-slate-700">Alíquota Efetiva</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(([cenario, valor]) => {
            const aliqEfetiva = receitaTotal > 0 ? (valor / receitaTotal) * 100 : 0;
            const isBest = cenario === bestScenarioName;
            return (
              <tr
                key={cenario}
                className={
                  isBest
                    ? 'bg-green-50 border-l-4 border-green-500 font-semibold'
                    : 'border-b border-slate-100'
                }
              >
                <td className="p-3 text-slate-700">
                  {cenario}
                  {isBest && (
                    <span className="ml-2 text-xs font-semibold bg-green-100 text-green-700 px-2 py-1 rounded-full align-middle">
                      Mais Vantajoso
                    </span>
                  )}
                </td>
                <td className="p-3 text-slate-800 font-medium text-right">
                  {formatCurrency(valor)}
                </td>
                <td className="p-3 text-slate-600 text-right">
                  {formatNumber(aliqEfetiva)}%
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
