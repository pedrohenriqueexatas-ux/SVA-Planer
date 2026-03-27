/**
 * Tipos do módulo Cenários Tributários (portado de index_calc.html).
 */

export type TaxProductType =
  | 'LIVROS'
  | 'JORNAIS'
  | 'STREAMING'
  | 'SCM';

export interface TaxProduct {
  id: string;
  nome: string;
  tipo: TaxProductType;
  preco: number;
  clientes: number;
  receita?: number;
}

/** Linha editável "Total em SCM" (nome, tipo, preço, clientes; receita = preço × clientes). */
export interface ScmRow {
  nome: string;
  tipo: TaxProductType;
  preco: number;
  clientes: number;
}

export interface TaxPartilha {
  IRPJ?: number;
  CSLL?: number;
  Cofins?: number;
  PIS?: number;
  CPP?: number;
  ICMS?: number;
  ISS?: number;
}

export interface TaxFaixa {
  rbt12Max: number;
  aliquotaNominal: number;
  parcelaDeduzir: number;
  partilha?: TaxPartilha;
}

export interface TaxInputs {
  usarProdutos: boolean;
  produtos: TaxProduct[];
  receitaMensal: number;
  rbt12: number | null;
  valorFolha: number;
  aliqInss: number;
  fatorR: number;
  aliqIssFora: number;
  aliqIcmsFora: number;
  aliqIBS: number;
  aliqCBS: number;
  comprasMensais: number;
  lrDeducoes: number;
  lrCPV: number;
  lrDespesasOp: number;
  lrOutrasRec: number;
  lrOutrasDesp: number;
}

export interface TaxScenarioDetail {
  [tributo: string]: number;
}

export interface TaxScenarioMemoria {
  valor?: number;
  TOTAL?: number;
  detalhamento?: TaxScenarioDetail;
}

export interface TaxMemoryEntradaDetalhe {
  valor: number;
  detalhamento?: Record<string, number>;
  entradas?: Record<string, unknown>;
}

export interface TaxMemory {
  entradas: {
    usarProdutos: boolean;
    receita_base: string;
    R_total?: string;
    rbt12: string;
    decomposicao: {
      livros: string;
      jornais: string;
      streaming: string;
      scm: string;
    };
  };
  /** Detalhes por chave exata do cenário (ex.: "Cenário I: Simples, Anexo III (ISS->ICMS)") */
  memoriaDetalhes?: Record<string, TaxMemoryEntradaDetalhe>;
  [key: string]: unknown;
}

export interface TaxScenarioResult {
  resultado: Record<string, number>;
  memoria: TaxMemory;
  flags: { ultrapassa36: boolean; ultrapassa48: boolean };
  /** Mapeia cada chave de resultado para a chave em memoriaDetalhes (igual ao nome do cenário). */
  scenarioToMemoria: Record<string, string>;
}

export const TAX_PRODUCT_TYPES: { id: TaxProductType; label: string }[] = [
  { id: 'LIVROS', label: 'Livros' },
  { id: 'JORNAIS', label: 'Jornais' },
  { id: 'STREAMING', label: 'Streaming' },
  { id: 'SCM', label: 'Serviço de Comunicação - SCM' },
];
