import React, { useState, useRef, useCallback, useEffect } from 'react';
import type { TaxProduct, TaxInputs as TaxInputsType, TaxScenarioResult, TaxProductType, ScmRow } from './types';
import { DEFAULT_TAX_PRODUCTS } from './defaults';
import { calculateTaxScenarios } from './taxEngine';
import { parseCurrency } from './utils';
import { TaxProductTable } from './components/TaxProductTable';
import { TaxInputs } from './components/TaxInputs';
import { TaxReformaTabs } from './components/TaxReformaTabs';
import { TaxResultsTable } from './components/TaxResultsTable';
import { TaxKpiCards } from './components/TaxKpiCards';
import { TaxCharts } from './components/TaxCharts';
import { TaxReport } from './components/TaxReport';
import { TaxExport } from './components/TaxExport';
import { Loader2 } from 'lucide-react';
import type { Combo, CombinationResult } from '../../types';

const TIPO_PADRAO: TaxProductType = 'SCM';

/**
 * Agrega por produto (SVA): uma linha por produto que compõe os combos.
 * Clientes = soma dos clientes dos combos que incluem esse produto; Receita = preço do SVA × clientes.
 */
function resultsToTaxProducts(results: CombinationResult[], combos: Combo[]): TaxProduct[] {
  const comboClientes = new Map<string, number>();
  combos.forEach((c) => comboClientes.set(c.id, c.clientes ?? 0));

  const bySva = new Map<string, { name: string; preco: number; clientes: number }>();
  results.forEach((r) => {
    const clientesCombo = comboClientes.get(r.comboId) ?? 0;
    r.selectedSVAs.forEach((sva) => {
      const cur = bySva.get(sva.id);
      if (!cur) {
        bySva.set(sva.id, { name: sva.name, preco: sva.currentPrice, clientes: clientesCombo });
      } else {
        cur.clientes += clientesCombo;
      }
    });
  });

  return Array.from(bySva.entries()).map(([id, { name, preco, clientes }]) => ({
    id,
    nome: name,
    tipo: TIPO_PADRAO,
    preco,
    clientes,
    receita: preco * clientes,
  }));
}

const STORAGE_KEY = 'sva_planner_tax_v1';

interface TaxPersistedState {
  produtos: TaxProduct[];
  usarProdutos: boolean;
  scmRow?: ScmRow | null;
  receitaMensal: string;
  rbt12: string;
  valorFolha: string;
  aliqInss: string;
  aliqIssFora: string;
  aliqIcmsFora: string;
  fatorR: number;
  aliqIBS: string;
  aliqCBS: string;
  comprasMensais: string;
  lrDeducoes: string;
  lrCPV: string;
  lrDespesasOp: string;
  lrOutrasRec: string;
  lrOutrasDesp: string;
}

function loadPersisted(): Partial<TaxPersistedState> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as TaxPersistedState;
    if (!data || typeof data !== 'object') return null;
    if (Array.isArray(data.produtos)) {
      data.produtos = data.produtos.map((p) => ({
        ...p,
        receita: p.receita ?? (p.preco * p.clientes),
      }));
    }
    return data;
  } catch {
    return null;
  }
}

function getInitialProdutos(): TaxProduct[] {
  const loaded = loadPersisted();
  if (loaded?.produtos && Array.isArray(loaded.produtos) && loaded.produtos.length > 0) {
    return loaded.produtos;
  }
  return DEFAULT_TAX_PRODUCTS.map((p) => ({
    ...p,
    receita: p.preco * p.clientes,
  }));
}

export interface TaxScenariosViewProps {
  combos?: Combo[];
  results?: CombinationResult[];
}

export function TaxScenariosView({ combos = [], results = [] }: TaxScenariosViewProps) {
  const [produtos, setProdutos] = useState<TaxProduct[]>(() =>
    results.length > 0 ? resultsToTaxProducts(results, combos) : getInitialProdutos()
  );
  const [usarProdutos, setUsarProdutos] = useState(() => loadPersisted()?.usarProdutos ?? true);
  const [receitaMensal, setReceitaMensal] = useState(() => loadPersisted()?.receitaMensal ?? '150.000,00');
  const [rbt12, setRbt12] = useState(() => loadPersisted()?.rbt12 ?? '1.650.000,00');
  const [valorFolha, setValorFolha] = useState(() => loadPersisted()?.valorFolha ?? '10000,00');
  const [aliqInss, setAliqInss] = useState(() => loadPersisted()?.aliqInss ?? '20');
  const [aliqIssFora, setAliqIssFora] = useState(() => loadPersisted()?.aliqIssFora ?? '0');
  const [aliqIcmsFora, setAliqIcmsFora] = useState(() => loadPersisted()?.aliqIcmsFora ?? '20');
  const [fatorR, setFatorR] = useState(() => loadPersisted()?.fatorR ?? 28);
  const [aliqIBS, setAliqIBS] = useState(() => loadPersisted()?.aliqIBS ?? '17.5');
  const [aliqCBS, setAliqCBS] = useState(() => loadPersisted()?.aliqCBS ?? '8.5');
  const [comprasMensais, setComprasMensais] = useState(() => loadPersisted()?.comprasMensais ?? '4000');
  const [lrDeducoes, setLrDeducoes] = useState(() => loadPersisted()?.lrDeducoes ?? '0');
  const [lrCPV, setLrCPV] = useState(() => loadPersisted()?.lrCPV ?? '0');
  const [lrDespesasOp, setLrDespesasOp] = useState(() => loadPersisted()?.lrDespesasOp ?? '0');
  const [lrOutrasRec, setLrOutrasRec] = useState(() => loadPersisted()?.lrOutrasRec ?? '0');
  const [lrOutrasDesp, setLrOutrasDesp] = useState(() => loadPersisted()?.lrOutrasDesp ?? '0');
  const [scmRow, setScmRow] = useState<ScmRow | null>(() => loadPersisted()?.scmRow ?? null);

  const [result, setResult] = useState<TaxScenarioResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const resultsContentRef = useRef<HTMLDivElement>(null);

  // Sincroniza a tabela com os produtos (SVAs) dos combos: uma linha por produto, clientes e receita agregados.
  useEffect(() => {
    if (results.length > 0) {
      setProdutos(resultsToTaxProducts(results, combos));
    }
  }, [results, combos]);

  useEffect(() => {
    const state: TaxPersistedState = {
      produtos,
      usarProdutos,
      scmRow,
      receitaMensal,
      rbt12,
      valorFolha,
      aliqInss,
      aliqIssFora,
      aliqIcmsFora,
      fatorR,
      aliqIBS,
      aliqCBS,
      comprasMensais,
      lrDeducoes,
      lrCPV,
      lrDespesasOp,
      lrOutrasRec,
      lrOutrasDesp,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota or disabled storage
    }
  }, [
    produtos,
    usarProdutos,
    scmRow,
    receitaMensal,
    rbt12,
    valorFolha,
    aliqInss,
    aliqIssFora,
    aliqIcmsFora,
    fatorR,
    aliqIBS,
    aliqCBS,
    comprasMensais,
    lrDeducoes,
    lrCPV,
    lrDespesasOp,
    lrOutrasRec,
    lrOutrasDesp,
  ]);

  const somaTotalPlanos = combos.reduce(
    (acc, c) => acc + c.totalPrice * (c.clientes ?? 0),
    0
  );
  const totalClientesPlanos = combos.reduce(
    (acc, c) => acc + (c.clientes ?? 0),
    0
  );
  const receitaTotalProdutos = produtos.reduce(
    (acc, p) => acc + (p.receita ?? p.preco * p.clientes),
    0
  );
  const totalSCM = somaTotalPlanos - receitaTotalProdutos;
  const effectiveScmRow: ScmRow | null =
    totalSCM != null && totalClientesPlanos != null
      ? scmRow ?? {
          nome: 'Total em SCM',
          tipo: 'SCM',
          preco: totalClientesPlanos > 0 ? totalSCM / totalClientesPlanos : 0,
          clientes: totalClientesPlanos,
        }
      : null;

  const runCalculation = useCallback(() => {
    setIsCalculating(true);
    const receitaNum = parseCurrency(receitaMensal);
    const rbt12Val = rbt12.trim() ? parseCurrency(rbt12) : null;

    const produtosComReceita = produtos.map((p) => ({
      ...p,
      receita: p.receita ?? p.preco * p.clientes,
    }));
    const produtosParaEngine = effectiveScmRow
      ? [
          ...produtosComReceita,
          {
            id: 'scm_total',
            nome: effectiveScmRow.nome,
            tipo: effectiveScmRow.tipo,
            preco: effectiveScmRow.preco,
            clientes: effectiveScmRow.clientes,
            receita: effectiveScmRow.preco * effectiveScmRow.clientes,
          },
        ]
      : produtosComReceita;

    const inputs: TaxInputsType = {
      usarProdutos,
      produtos: produtosParaEngine,
      receitaMensal: receitaNum,
      rbt12: rbt12Val,
      valorFolha: parseCurrency(valorFolha),
      aliqInss: parseCurrency(aliqInss),
      fatorR,
      aliqIssFora: parseCurrency(aliqIssFora),
      aliqIcmsFora: parseCurrency(aliqIcmsFora),
      aliqIBS: parseCurrency(aliqIBS),
      aliqCBS: parseCurrency(aliqCBS),
      comprasMensais: parseCurrency(comprasMensais),
      lrDeducoes: parseCurrency(lrDeducoes),
      lrCPV: parseCurrency(lrCPV),
      lrDespesasOp: parseCurrency(lrDespesasOp),
      lrOutrasRec: parseCurrency(lrOutrasRec),
      lrOutrasDesp: parseCurrency(lrOutrasDesp),
    };

    setTimeout(() => {
      try {
        const output = calculateTaxScenarios(inputs);
        setResult(output);
      } finally {
        setIsCalculating(false);
      }
    }, 100);
  }, [
    usarProdutos,
    produtos,
    effectiveScmRow,
    receitaMensal,
    rbt12,
    valorFolha,
    aliqInss,
    fatorR,
    aliqIssFora,
    aliqIcmsFora,
    aliqIBS,
    aliqCBS,
    comprasMensais,
    lrDeducoes,
    lrCPV,
    lrDespesasOp,
    lrOutrasRec,
    lrOutrasDesp,
  ]);

  const bestScenarioName =
    result != null && Object.keys(result.resultado).length > 0
      ? Object.entries(result.resultado).reduce((best, curr) =>
          curr[1] < best[1] ? curr : best
        )[0]
      : null;
  const bestValue = bestScenarioName ? result!.resultado[bestScenarioName] : null;
  const worstValue =
    result != null && Object.keys(result.resultado).length > 0
      ? Math.max(...Object.values(result.resultado))
      : null;
  const receitaTotal =
    result?.memoria?.entradas?.receita_base != null
      ? parseFloat(String(result.memoria.entradas.receita_base))
      : result?.memoria?.entradas?.R_total != null
        ? parseFloat(String(result.memoria.entradas.R_total))
        : 0;

  const bestDetails =
    result && bestScenarioName && result.memoria?.memoriaDetalhes?.[bestScenarioName]
      ? result.memoria.memoriaDetalhes[bestScenarioName].detalhamento ?? null
      : null;

  const thresholdNotice =
    result?.flags.ultrapassa48 === true
      ? 'RBT12 > R$ 4,8 mi: Simples indisponível. Exibindo Presumido, Real e Reforma.'
      : result?.flags.ultrapassa36 === true
        ? 'RBT12 > R$ 3,6 mi: ICMS/ISS por fora do DAS conforme parâmetros.'
        : null;

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-center gap-4 text-center">
        <div className="bg-indigo-100 p-3 rounded-xl text-indigo-600">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="40"
            height="40"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
            <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
            <path d="M12 12h.01" />
            <path d="M12 17h.01" />
            <path d="M12 7h.01" />
          </svg>
        </div>
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800">
            Calculadora e Dashboard de Cenários Tributários
          </h1>
          <p className="text-slate-500 mt-2">Agora com produtos e precificação por cliente.</p>
        </div>
      </div>

      <TaxProductTable
        produtos={produtos}
        setProdutos={setProdutos}
        usarProdutos={usarProdutos}
        setUsarProdutos={setUsarProdutos}
        scmRow={effectiveScmRow}
        onScmRowChange={setScmRow}
        somaTotalPlanos={somaTotalPlanos}
      />

      <TaxInputs
        receitaMensal={receitaMensal}
        setReceitaMensal={setReceitaMensal}
        rbt12={rbt12}
        setRbt12={setRbt12}
        valorFolha={valorFolha}
        setValorFolha={setValorFolha}
        aliqInss={aliqInss}
        setAliqInss={setAliqInss}
        aliqIssFora={aliqIssFora}
        setAliqIssFora={setAliqIssFora}
        aliqIcmsFora={aliqIcmsFora}
        setAliqIcmsFora={setAliqIcmsFora}
        fatorR={fatorR}
        setFatorR={setFatorR}
      />

      <div className="mb-8">
        <TaxReformaTabs
          aliqIBS={aliqIBS}
          setAliqIBS={setAliqIBS}
          aliqCBS={aliqCBS}
          setAliqCBS={setAliqCBS}
          comprasMensais={comprasMensais}
          setComprasMensais={setComprasMensais}
          lrDeducoes={lrDeducoes}
          setLrDeducoes={setLrDeducoes}
          lrCPV={lrCPV}
          setLrCPV={setLrCPV}
          lrDespesasOp={lrDespesasOp}
          setLrDespesasOp={setLrDespesasOp}
          lrOutrasRec={lrOutrasRec}
          setLrOutrasRec={setLrOutrasRec}
          lrOutrasDesp={lrOutrasDesp}
          setLrOutrasDesp={setLrOutrasDesp}
        />
      </div>

      <div className="text-center">
        <button
          type="button"
          onClick={runCalculation}
          disabled={isCalculating}
          className="font-semibold py-3 px-6 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-70 transition-colors inline-flex items-center gap-2"
        >
          {isCalculating ? (
            <>
              <Loader2 size={20} className="animate-spin" />
              Analisando...
            </>
          ) : (
            'Analisar Cenários'
          )}
        </button>
      </div>

      {result && (
        <div ref={resultsContentRef} className="mt-10 space-y-8">
          {thresholdNotice && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg text-sm">
              {thresholdNotice}
            </div>
          )}

          <div>
            <h2 className="text-xl md:text-2xl font-bold text-slate-800 text-center mb-6">
              Resultados da Simulação
            </h2>
            <TaxResultsTable
              output={result}
              bestScenarioName={bestScenarioName}
              receitaTotal={receitaTotal}
            />
          </div>

          <div>
            <h2 className="text-xl md:text-2xl font-bold text-slate-800 text-center mb-6">
              Dashboard Comparativo
            </h2>
            <TaxKpiCards
              bestScenarioName={bestScenarioName}
              bestValue={bestValue}
              worstValue={worstValue}
            />
            <TaxCharts
              output={result}
              bestScenarioName={bestScenarioName}
              bestDetails={bestDetails}
            />
          </div>

          <TaxReport
            output={result}
            memoria={result.memoria}
            bestScenarioName={bestScenarioName}
            receitaTotal={receitaTotal}
          />

          <TaxExport resultsContentRef={resultsContentRef} />
        </div>
      )}

      <p className="text-xs text-slate-500 text-center border-t pt-6">
        <strong>Aviso:</strong> Ferramenta de simulação. Valide os resultados com
        contador/tributarista.
      </p>
    </div>
  );
}
