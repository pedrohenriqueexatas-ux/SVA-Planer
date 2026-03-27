/**
 * Tabelas do Simples Nacional e constantes tributárias (portado de index_calc.html).
 */

import type { TaxFaixa, TaxPartilha } from './types';

export interface AnexoTable {
  nome: string;
  faixas: TaxFaixa[];
}

export const TABELAS_SIMPLES: {
  anexo1: AnexoTable;
  anexo3: AnexoTable;
  anexo5: AnexoTable & { partilhaIlustrativa: TaxPartilha };
} = {
  anexo1: {
    nome: 'Anexo I (Comércio)',
    faixas: [
      { rbt12Max: 180000, aliquotaNominal: 0.04, parcelaDeduzir: 0, partilha: { IRPJ: 0.055, CSLL: 0.035, Cofins: 0.1274, PIS: 0.0276, CPP: 0.415, ICMS: 0.34 } },
      { rbt12Max: 360000, aliquotaNominal: 0.073, parcelaDeduzir: 5940, partilha: { IRPJ: 0.055, CSLL: 0.035, Cofins: 0.1274, PIS: 0.0276, CPP: 0.415, ICMS: 0.34 } },
      { rbt12Max: 720000, aliquotaNominal: 0.095, parcelaDeduzir: 13860, partilha: { IRPJ: 0.055, CSLL: 0.035, Cofins: 0.1274, PIS: 0.0276, CPP: 0.42, ICMS: 0.335 } },
      { rbt12Max: 1800000, aliquotaNominal: 0.107, parcelaDeduzir: 22500, partilha: { IRPJ: 0.055, CSLL: 0.035, Cofins: 0.1274, PIS: 0.0276, CPP: 0.42, ICMS: 0.335 } },
      { rbt12Max: 3600000, aliquotaNominal: 0.143, parcelaDeduzir: 87300, partilha: { IRPJ: 0.055, CSLL: 0.035, Cofins: 0.1274, PIS: 0.0276, CPP: 0.42, ICMS: 0.335 } },
      { rbt12Max: Infinity, aliquotaNominal: 0.19, parcelaDeduzir: 378000, partilha: { IRPJ: 0.135, CSLL: 0.1, Cofins: 0.2827, PIS: 0.0613, CPP: 0.421, ICMS: 0 } },
    ],
  },
  anexo3: {
    nome: 'Anexo III (Serviços)',
    faixas: [
      { rbt12Max: 180000, aliquotaNominal: 0.06, parcelaDeduzir: 0, partilha: { IRPJ: 0.04, CSLL: 0.035, Cofins: 0.1282, PIS: 0.0278, CPP: 0.434, ISS: 0.335 } },
      { rbt12Max: 360000, aliquotaNominal: 0.112, parcelaDeduzir: 9360, partilha: { IRPJ: 0.04, CSLL: 0.035, Cofins: 0.1405, PIS: 0.0305, CPP: 0.434, ISS: 0.32 } },
      { rbt12Max: 720000, aliquotaNominal: 0.135, parcelaDeduzir: 17640, partilha: { IRPJ: 0.04, CSLL: 0.035, Cofins: 0.1364, PIS: 0.0296, CPP: 0.434, ISS: 0.325 } },
      { rbt12Max: 1800000, aliquotaNominal: 0.16, parcelaDeduzir: 35640, partilha: { IRPJ: 0.04, CSLL: 0.035, Cofins: 0.1364, PIS: 0.0296, CPP: 0.434, ISS: 0.325 } },
      { rbt12Max: 3600000, aliquotaNominal: 0.21, parcelaDeduzir: 125640, partilha: { IRPJ: 0.04, CSLL: 0.035, Cofins: 0.1282, PIS: 0.0278, CPP: 0.434, ISS: 0.335 } },
      { rbt12Max: Infinity, aliquotaNominal: 0.33, parcelaDeduzir: 648000, partilha: { IRPJ: 0.35, CSLL: 0.15, Cofins: 0.1603, PIS: 0.0347, CPP: 0.305, ISS: 0 } },
    ],
  },
  anexo5: {
    nome: 'Anexo V (Serviços)',
    partilhaIlustrativa: { IRPJ: 0.04, CSLL: 0.035, Cofins: 0.14, PIS: 0.03, CPP: 0.435, ISS: 0.32 },
    faixas: [
      { rbt12Max: 180000, aliquotaNominal: 0.155, parcelaDeduzir: 0 },
      { rbt12Max: 360000, aliquotaNominal: 0.18, parcelaDeduzir: 4500 },
      { rbt12Max: 720000, aliquotaNominal: 0.195, parcelaDeduzir: 9900 },
      { rbt12Max: 1800000, aliquotaNominal: 0.205, parcelaDeduzir: 17100 },
      { rbt12Max: 3600000, aliquotaNominal: 0.23, parcelaDeduzir: 62100 },
      { rbt12Max: Infinity, aliquotaNominal: 0.305, parcelaDeduzir: 540000 },
    ],
  },
};

/** Constantes numéricas usadas como Decimal no engine (valores já em decimal, ex: 0.15 = 15%) */
export const ALIQ_IRPJ = 0.15;
export const ALIQ_CSLL = 0.09;
export const ALIQ_ADIC_IRPJ = 0.1;
export const ALIQ_PIS = 0.0065;
export const ALIQ_COFINS = 0.03;
export const LIMITE_BASE_MENSAL_ADICIONAL = 20000;
export const BASE_SERVICOS = 0.32;
export const BASE_LIVROS = 0.08;
export const BASE_CSLL_LIVROS = 0.12;
export const DEFAULT_ICMS_FORA = 0.2;
export const LIMITE_RBT12_ICMS_FORA = 3600000;
export const LIMITE_RBT12_SIMPLES_MAX = 4800000;

/** PIS/COFINS não-cumulativo (Lucro Real) */
export const ALIQ_PIS_NC = 0.0165;
export const ALIQ_COFINS_NC = 0.076;

export const NOMES_CENARIOS = [
  'Cenário I: Simples, Anexo III (ISS->ICMS)',
  'Cenário II: Simples Nacional Ação Judicial',
  'Cenário III: Simples Nacional Segregação',
  'Cenário IV: Simples Nacional (Ação + Segregação)',
  'Cenário V: Lucro Presumido',
  'Cenário VI: Lucro Presumido Ação Judicial',
  'Cenário VII: Lucro Presumido Segregação',
  'Cenário VIII: Lucro Presumido (Ação + Segregação)',
  'Cenário IX: Reforma Tributária',
  'Cenário X: Reforma Tributária sem SVA',
  'Cenário XI: Lucro Real',
  'Cenário XII: Lucro Real Ação Judicial',
  'Cenário XIII: Lucro Real Segregação',
  'Cenário XIV: Lucro Real (Ação + Segregação)',
] as const;
