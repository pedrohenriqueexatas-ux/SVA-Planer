import React, { useState } from 'react';

type TabId = 'ibs' | 'cbs' | 'creditos' | 'lucroreal';

const inputClass =
  'w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500';

interface TaxReformaTabsProps {
  aliqIBS: string;
  setAliqIBS: (v: string) => void;
  aliqCBS: string;
  setAliqCBS: (v: string) => void;
  comprasMensais: string;
  setComprasMensais: (v: string) => void;
  lrDeducoes: string;
  setLrDeducoes: (v: string) => void;
  lrCPV: string;
  setLrCPV: (v: string) => void;
  lrDespesasOp: string;
  setLrDespesasOp: (v: string) => void;
  lrOutrasRec: string;
  setLrOutrasRec: (v: string) => void;
  lrOutrasDesp: string;
  setLrOutrasDesp: (v: string) => void;
}

export function TaxReformaTabs({
  aliqIBS,
  setAliqIBS,
  aliqCBS,
  setAliqCBS,
  comprasMensais,
  setComprasMensais,
  lrDeducoes,
  setLrDeducoes,
  lrCPV,
  setLrCPV,
  lrDespesasOp,
  setLrDespesasOp,
  lrOutrasRec,
  setLrOutrasRec,
  lrOutrasDesp,
  setLrOutrasDesp,
}: TaxReformaTabsProps) {
  const [activeTab, setActiveTab] = useState<TabId>('ibs');

  const tabClass = (id: TabId) =>
    `text-sm font-medium px-4 py-2 rounded-lg border transition-colors cursor-pointer ${
      activeTab === id
        ? 'bg-indigo-600 text-white border-indigo-600'
        : 'bg-indigo-50 text-indigo-600 border-transparent hover:bg-indigo-100'
    }`;

  return (
    <div className="md:col-span-2 pt-4 mt-4 border-t border-slate-200">
      <h3 className="text-lg font-semibold text-slate-800 mb-2">
        Simulação: Reforma Tributária (IBS/CBS) & Lucro Real
      </h3>
      <div className="flex flex-wrap gap-2 mb-3">
        <button type="button" className={tabClass('ibs')} onClick={() => setActiveTab('ibs')}>
          IBS
        </button>
        <button type="button" className={tabClass('cbs')} onClick={() => setActiveTab('cbs')}>
          CBS
        </button>
        <button type="button" className={tabClass('creditos')} onClick={() => setActiveTab('creditos')}>
          Compras (Base de Crédito)
        </button>
        <button type="button" className={tabClass('lucroreal')} onClick={() => setActiveTab('lucroreal')}>
          Lucro Real – Custo & Despesas
        </button>
      </div>

      {activeTab === 'ibs' && (
        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
          <label htmlFor="aliqIBS" className="block text-sm font-medium text-slate-700 mb-2">
            Alíquota IBS nas saídas (%)
          </label>
          <input
            id="aliqIBS"
            type="text"
            className={inputClass}
            value={aliqIBS}
            onChange={(e) => setAliqIBS(e.target.value)}
          />
          <p className="text-xs text-slate-500 mt-2">Use a alíquota projetada de IBS nas saídas.</p>
        </div>
      )}

      {activeTab === 'cbs' && (
        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
          <label htmlFor="aliqCBS" className="block text-sm font-medium text-slate-700 mb-2">
            Alíquota CBS nas saídas (%)
          </label>
          <input
            id="aliqCBS"
            type="text"
            className={inputClass}
            value={aliqCBS}
            onChange={(e) => setAliqCBS(e.target.value)}
          />
          <p className="text-xs text-slate-500 mt-2">Use a alíquota projetada de CBS nas saídas.</p>
        </div>
      )}

      {activeTab === 'creditos' && (
        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
          <label htmlFor="comprasMensais" className="block text-sm font-medium text-slate-700 mb-2">
            Compras / Insumos do período (R$)
          </label>
          <input
            id="comprasMensais"
            type="text"
            className={inputClass}
            value={comprasMensais}
            onChange={(e) => setComprasMensais(e.target.value)}
          />
          <p className="text-xs text-slate-500 mt-2">
            Crédito de IBS e CBS: <strong>Compras × alíquota</strong>.
          </p>
        </div>
      )}

      {activeTab === 'lucroreal' && (
        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
          <h4 className="font-semibold text-slate-800 mb-3">Parâmetros do Lucro Real (Mensal)</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="lrDeducoes" className="block text-sm font-medium text-slate-700 mb-1">
                Deduções da Receita (R$)
              </label>
              <input
                id="lrDeducoes"
                type="text"
                className={inputClass}
                value={lrDeducoes}
                onChange={(e) => setLrDeducoes(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="lrCPV" className="block text-sm font-medium text-slate-700 mb-1">
                CPV/CSV (R$)
              </label>
              <input
                id="lrCPV"
                type="text"
                className={inputClass}
                value={lrCPV}
                onChange={(e) => setLrCPV(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="lrDespesasOp" className="block text-sm font-medium text-slate-700 mb-1">
                Despesas Operacionais (R$)
              </label>
              <input
                id="lrDespesasOp"
                type="text"
                className={inputClass}
                value={lrDespesasOp}
                onChange={(e) => setLrDespesasOp(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="lrOutrasRec" className="block text-sm font-medium text-slate-700 mb-1">
                Outras Receitas (R$)
              </label>
              <input
                id="lrOutrasRec"
                type="text"
                className={inputClass}
                value={lrOutrasRec}
                onChange={(e) => setLrOutrasRec(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="lrOutrasDesp" className="block text-sm font-medium text-slate-700 mb-1">
                Outras Despesas (R$)
              </label>
              <input
                id="lrOutrasDesp"
                type="text"
                className={inputClass}
                value={lrOutrasDesp}
                onChange={(e) => setLrOutrasDesp(e.target.value)}
              />
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-3">
            DRE: Receita Bruta − (impostos sobre receita, se aplicável ao cenário) − Deduções =
            Receita Líquida → CPV → Despesas/Outras → LAIR → IRPJ/CSLL.
          </p>
        </div>
      )}
    </div>
  );
}
