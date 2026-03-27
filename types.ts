
export interface SVA {
  id: string;
  name: string;
  currentPrice: number;
  minPrice: number;
  maxPrice: number;
  active: boolean;
  description?: string;
}

export interface Combo {
  id: string;
  name: string;
  totalPrice: number;
  maxSVAs?: number;
  /** Quantidade de clientes/assinantes do plano (default 0). */
  clientes?: number;
}

export interface SystemParams {
  targetPercentage: number; // e.g., 60 for 60%
  minPercentage: number;    // e.g., 55
  maxPercentage: number;    // e.g., 65
  maxSVAsLimit: number;
  weightDeviation: number;
  weightQuantity: number;
  fixedPenaltyOutRange: number;
}

export interface CombinationResult {
  comboId: string;
  comboName: string;
  totalPrice: number;
  selectedSVAs: SVA[];
  sumSVA: number;
  scmValue: number;
  percentageSVA: number;
  status: 'OK' | 'INVIÁVEL';
  penalty: number;
  reason?: string;
}

export interface EvaluationDetail {
  subset: SVA[];
  sumSVA: number;
  percentageSVA: number;
  penalty: number;
}

export interface CalculationReport {
  results: CombinationResult[];
  averageSVA: number;
  averageDeviation: number;
  okCount: number;
  inviableCount: number;
  timestamp: number;
}

export interface AppState {
  svas: SVA[];
  combos: Combo[];
  params: SystemParams;
  history: CalculationReport[];
}
