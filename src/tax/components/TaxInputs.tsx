import React from 'react';

interface TaxInputsProps {
  receitaMensal: string;
  setReceitaMensal: (v: string) => void;
  rbt12: string;
  setRbt12: (v: string) => void;
  valorFolha: string;
  setValorFolha: (v: string) => void;
  aliqInss: string;
  setAliqInss: (v: string) => void;
  aliqIssFora: string;
  setAliqIssFora: (v: string) => void;
  aliqIcmsFora: string;
  setAliqIcmsFora: (v: string) => void;
  fatorR: number;
  setFatorR: (v: number) => void;
}

const inputClass =
  'w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500';

export function TaxInputs({
  receitaMensal,
  setReceitaMensal,
  rbt12,
  setRbt12,
  valorFolha,
  setValorFolha,
  aliqInss,
  setAliqInss,
  aliqIssFora,
  setAliqIssFora,
  aliqIcmsFora,
  setAliqIcmsFora,
  fatorR,
  setFatorR,
}: TaxInputsProps) {
  return (
    <div id="calculator-form" className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
      <div>
        <label htmlFor="receitaMensal" className="block text-sm font-medium text-slate-700 mb-2">
          Receita Mensal (R$){' '}
          <span className="text-slate-400">(usada se não marcar “Usar produtos”)</span>
        </label>
        <input
          id="receitaMensal"
          type="text"
          className={inputClass}
          placeholder="Ex: 150.000,00"
          value={receitaMensal}
          onChange={(e) => setReceitaMensal(e.target.value)}
        />
      </div>
      <div>
        <label htmlFor="rbt12" className="block text-sm font-medium text-slate-700 mb-2">
          RBT12 (últimos 12 meses)
        </label>
        <input
          id="rbt12"
          type="text"
          className={inputClass}
          placeholder="Ex: 1.650.000,00"
          value={rbt12}
          onChange={(e) => setRbt12(e.target.value)}
        />
      </div>
      <div>
        <label htmlFor="valorFolha" className="block text-sm font-medium text-slate-700 mb-2">
          Valor da Folha (R$)
        </label>
        <input
          id="valorFolha"
          type="text"
          className={inputClass}
          value={valorFolha}
          onChange={(e) => setValorFolha(e.target.value)}
        />
      </div>
      <div>
        <label htmlFor="aliqInss" className="block text-sm font-medium text-slate-700 mb-2">
          Alíquota INSS Patronal (%)
        </label>
        <input
          id="aliqInss"
          type="text"
          className={inputClass}
          value={aliqInss}
          onChange={(e) => setAliqInss(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="aliqIssFora" className="block text-sm font-medium text-slate-700 mb-2">
          Alíquota ISS por fora (%)
        </label>
        <input
          id="aliqIssFora"
          type="text"
          className={inputClass}
          value={aliqIssFora}
          onChange={(e) => setAliqIssFora(e.target.value)}
        />
      </div>
      <div>
        <label htmlFor="aliqIcmsFora" className="block text-sm font-medium text-slate-700 mb-2">
          Alíquota ICMS por fora (%)
        </label>
        <input
          id="aliqIcmsFora"
          type="text"
          className={inputClass}
          value={aliqIcmsFora}
          onChange={(e) => setAliqIcmsFora(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="fatorR" className="block text-sm font-medium text-slate-700 mb-2">
          Fator R (Simples) – %
        </label>
        <input
          id="fatorR"
          type="number"
          step="0.01"
          className={inputClass}
          value={fatorR}
          onChange={(e) => setFatorR(parseFloat(e.target.value) || 0)}
        />
      </div>
    </div>
  );
}
