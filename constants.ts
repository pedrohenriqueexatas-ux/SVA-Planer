
import { SVA, Combo, SystemParams } from './types';

export const INITIAL_SVAS: SVA[] = [
  { id: '1', name: 'e-books', currentPrice: 24.90, minPrice: 19.90, maxPrice: 35.90, active: true, description: 'Biblioteca digital completa' },
  { id: '2', name: 'Audiobooks', currentPrice: 8.50, minPrice: 5.10, maxPrice: 12.90, active: true, description: 'Livros narrados para ouvir em qualquer lugar' },
  { id: '3', name: 'JornalZ', currentPrice: 14.90, minPrice: 9.90, maxPrice: 25.30, active: true, description: 'Notícias em tempo real' },
  { id: '4', name: 'NewsPDF', currentPrice: 7.20, minPrice: 5.10, maxPrice: 12.90, active: true, description: 'Revistas e jornais em PDF' },
  { id: '5', name: 'YouPlay', currentPrice: 19.90, minPrice: 9.00, maxPrice: 39.90, active: true, description: 'Streaming de vídeos educacionais' },
];

export const INITIAL_COMBOS: Combo[] = [
  { id: 'c1', name: 'Fibra 100MB + Start', totalPrice: 89.90, clientes: 0 },
  { id: 'c2', name: 'Fibra 300MB + Family', totalPrice: 109.90, clientes: 0 },
  { id: 'c3', name: 'Fibra 600MB + Gamer', totalPrice: 149.90, clientes: 0 },
  { id: 'c4', name: 'Fibra 1GB + Ultra', totalPrice: 199.90, clientes: 0 },
  { id: 'c5', name: 'Promo Verão 200MB', totalPrice: 79.90, clientes: 0 },
];

export const INITIAL_PARAMS: SystemParams = {
  targetPercentage: 60, // Alvo central para maior benefício fiscal dentro da margem
  minPercentage: 45,
  maxPercentage: 65,
  maxSVAsLimit: 5,
  weightDeviation: 10,
  weightQuantity: 5,
  fixedPenaltyOutRange: 500, // Penalidade aumentada para forçar a entrada na nova faixa 45-65%
};
