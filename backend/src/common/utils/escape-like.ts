// Escapa curingas do LIKE para que a busca trate "%" e "_" como texto.
export const escapeLike = (texto: string) => texto.replace(/[\\%_]/g, '\\$&');