import React from 'react';
import type { TaxProduct, TaxProductType, ScmRow } from '../types';
import { TAX_PRODUCT_TYPES } from '../types';
import { Trash2 } from 'lucide-react';

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

interface TaxProductTableProps {
  produtos: TaxProduct[];
  setProdutos: React.Dispatch<React.SetStateAction<TaxProduct[]>>;
  usarProdutos: boolean;
  setUsarProdutos: (v: boolean) => void;
  /** Linha "Total em SCM" editável (uma linha abaixo da receita total). */
  scmRow: ScmRow | null;
  onScmRowChange: (row: ScmRow) => void;
  /** Soma total de todos os planos (combos): receita total dos combos. */
  somaTotalPlanos?: number;
}

export function TaxProductTable({
  produtos,
  setProdutos,
  usarProdutos,
  setUsarProdutos,
  scmRow,
  onScmRowChange,
  somaTotalPlanos,
}: TaxProductTableProps) {
  const updateProduto = (id: string, field: keyof TaxProduct, value: string | number) => {
    setProdutos((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const next = { ...p, [field]: value };
        if (field === 'preco' || field === 'clientes') {
          const preco = field === 'preco' ? (value as number) : p.preco;
          const clientes = field === 'clientes' ? (value as number) : p.clientes;
          next.receita = preco * clientes;
        }
        return next;
      })
    );
  };

  const addProduto = () => {
    setProdutos((prev) => [
      ...prev,
      {
        id: 'p_' + Math.random().toString(36).slice(2, 9),
        nome: '',
        tipo: 'LIVROS',
        preco: 0,
        clientes: 0,
      },
    ]);
  };

  const removeProduto = (id: string) => {
    setProdutos((prev) => prev.filter((p) => p.id !== id));
  };

  const receitaTotal = produtos.reduce(
    (acc, p) => acc + (p.receita ?? p.preco * p.clientes),
    0
  );

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold text-slate-800">Produtos e Precificação</h3>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={usarProdutos}
              onChange={(e) => setUsarProdutos(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Usar receita dos produtos nos cálculos
          </label>
          <button
            type="button"
            onClick={addProduto}
            className="font-semibold py-2 px-4 rounded-lg bg-slate-600 text-white hover:bg-slate-700 transition-colors"
          >
            Adicionar produto
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border rounded-lg border-slate-200">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="p-2 text-left font-medium text-slate-700">Produto</th>
              <th className="p-2 text-left font-medium text-slate-700">Tipo/Incidência</th>
              <th className="p-2 text-right font-medium text-slate-700">Preço por cliente (R$)</th>
              <th className="p-2 text-right font-medium text-slate-700">Clientes</th>
              <th className="p-2 text-right font-medium text-slate-700">Receita (R$)</th>
              <th className="p-2 text-right font-medium text-slate-700">Ações</th>
            </tr>
          </thead>
          <tbody>
            {produtos.map((p) => {
              const receita = p.receita ?? p.preco * p.clientes;
              return (
                <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                  <td className="p-2">
                    <input
                      className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                      placeholder="Ex: Plano X"
                      value={p.nome}
                      onChange={(e) => updateProduto(p.id, 'nome', e.target.value)}
                    />
                  </td>
                  <td className="p-2">
                    <select
                      className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:border-indigo-500"
                      value={p.tipo}
                      onChange={(e) => updateProduto(p.id, 'tipo', e.target.value as TaxProductType)}
                    >
                      {TAX_PRODUCT_TYPES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-2 text-right">
                    <input
                      type="number"
                      step="0.01"
                      className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-right w-24 focus:border-indigo-500"
                      value={p.preco || ''}
                      onChange={(e) => updateProduto(p.id, 'preco', parseFloat(e.target.value) || 0)}
                    />
                  </td>
                  <td className="p-2 text-right">
                    <input
                      type="number"
                      step="1"
                      className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-right w-20 focus:border-indigo-500"
                      value={p.clientes ?? ''}
                      onChange={(e) => updateProduto(p.id, 'clientes', parseInt(e.target.value, 10) || 0)}
                    />
                  </td>
                  <td className="p-2 text-right font-medium text-slate-700">
                    {formatCurrency(receita)}
                  </td>
                  <td className="p-2 text-right">
                    <button
                      type="button"
                      onClick={() => removeProduto(p.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded"
                      aria-label="Remover produto"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="bg-slate-50 border-t border-slate-200">
            <tr>
              <td colSpan={4} className="p-2 text-right font-medium text-slate-700">
                Receita total (produtos):
              </td>
              <td className="p-2 text-right font-bold text-slate-800">
                {formatCurrency(receitaTotal)}
              </td>
              <td />
            </tr>
            {scmRow != null && (
              <tr className="border-t border-slate-200 bg-indigo-50/50">
                <td className="p-2">
                  <input
                    className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="Ex: Total em SCM"
                    value={scmRow.nome}
                    onChange={(e) => onScmRowChange({ ...scmRow, nome: e.target.value })}
                  />
                </td>
                <td className="p-2">
                  <select
                    className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:border-indigo-500"
                    value={scmRow.tipo}
                    onChange={(e) =>
                      onScmRowChange({ ...scmRow, tipo: e.target.value as TaxProductType })
                    }
                  >
                    {TAX_PRODUCT_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-2 text-right">
                  <input
                    type="number"
                    step="0.01"
                    className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-right w-24 focus:border-indigo-500"
                    value={scmRow.preco || ''}
                    onChange={(e) =>
                      onScmRowChange({ ...scmRow, preco: parseFloat(e.target.value) || 0 })
                    }
                  />
                </td>
                <td className="p-2 text-right">
                  <input
                    type="number"
                    step="1"
                    className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-right w-20 focus:border-indigo-500"
                    value={scmRow.clientes ?? ''}
                    onChange={(e) =>
                      onScmRowChange({
                        ...scmRow,
                        clientes: parseInt(e.target.value, 10) || 0,
                      })
                    }
                  />
                </td>
                <td className="p-2 text-right font-medium text-indigo-800">
                  {formatCurrency(scmRow.preco * scmRow.clientes)}
                </td>
                <td className="p-2" />
              </tr>
            )}
            {somaTotalPlanos != null && (
              <tr className="border-t border-slate-200 bg-slate-100">
                <td colSpan={4} className="p-2 text-right font-medium text-slate-700">
                  Soma total de todos os planos:
                </td>
                <td className="p-2 text-right font-bold text-slate-900">
                  {formatCurrency(somaTotalPlanos)}
                </td>
                <td />
              </tr>
            )}
          </tfoot>
        </table>
      </div>

    </div>
  );
}
