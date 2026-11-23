// arestas: disciplina -> seus pré-requisitos diretos.
// Retorna true se definir `novosPrerequisitos` para `disciplinaId` criaria um ciclo,
// ou seja, se `disciplinaId` já é (direta ou indiretamente) pré-requisito de algum deles.
export function criaCiclo(
  disciplinaId: string,
  novosPrerequisitos: string[],
  arestas: Map<string, string[]>,
): boolean {
  const visitados = new Set<string>();
  const pilha = [...novosPrerequisitos];

  while (pilha.length) {
    const atual = pilha.pop() as string;
    if (atual === disciplinaId) return true;
    if (visitados.has(atual)) continue;
    visitados.add(atual);
    pilha.push(...(arestas.get(atual) ?? []));
  }
  return false;
}