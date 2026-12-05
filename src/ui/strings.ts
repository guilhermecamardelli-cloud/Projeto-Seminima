import ptBR from '../../content/strings/pt-BR.json';

export type StringKey = keyof typeof ptBR;

/** Interface texts live in content/strings (RNF-12); the UI reads them through here. */
export function t(key: StringKey): string {
  return ptBR[key];
}
