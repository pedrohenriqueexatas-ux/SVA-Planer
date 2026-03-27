import type { TaxProduct } from './types';

export const DEFAULT_TAX_PRODUCTS: TaxProduct[] = [
  { id: 'p_1', nome: 'Jornal A', tipo: 'JORNAIS', preco: 5, clientes: 200 },
  { id: 'p_2', nome: 'Livro A', tipo: 'LIVROS', preco: 120, clientes: 20 },
  { id: 'p_3', nome: 'Streaming', tipo: 'STREAMING', preco: 39.9, clientes: 100 },
  { id: 'p_4', nome: 'SCM Fixo', tipo: 'SCM', preco: 49.9, clientes: 80 },
];

export function createNewTaxProduct(overrides: Partial<TaxProduct> = {}): TaxProduct {
  return {
    id: 'p_' + Math.random().toString(36).slice(2, 9),
    nome: '',
    tipo: 'LIVROS',
    preco: 0,
    clientes: 0,
    ...overrides,
  };
}
