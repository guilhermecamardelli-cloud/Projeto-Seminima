import ptBR from '../../content/strings/pt-BR.json';

export type StringKey = keyof typeof ptBR;

/**
 * Interface texts live in content/strings (RNF-12); the UI reads them through here.
 * The values replace the names between braces: "Trastes {first} a {last}".
 */
export function t(key: StringKey, values: Readonly<Record<string, string | number>> = {}): string {
  return ptBR[key].replace(/\{(\w+)\}/g, (gap, name: string) => String(values[name] ?? gap));
}
