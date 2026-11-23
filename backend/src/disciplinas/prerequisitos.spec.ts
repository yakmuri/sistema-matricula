import { criaCiclo } from './prerequisitos';

describe('criaCiclo', () => {
  // C exige B, B exige A
  const arestas = new Map([
    ['C', ['B']],
    ['B', ['A']],
    ['A', []],
  ]);

  it('detecta ciclo direto', () => {
    expect(criaCiclo('A', ['B'], arestas)).toBe(true);
  });

  it('detecta ciclo indireto', () => {
    expect(criaCiclo('A', ['C'], arestas)).toBe(true);
  });

  it('aceita pré-requisito sem ciclo', () => {
    expect(criaCiclo('C', ['A'], arestas)).toBe(false);
  });

  it('aceita lista vazia', () => {
    expect(criaCiclo('A', [], arestas)).toBe(false);
  });
});