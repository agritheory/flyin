export function resolve(
  specifier: string,
  context: object,
  nextResolve: (specifier: string, context: object) => Promise<unknown>,
): Promise<unknown>

export function load(
  url: string,
  context: object,
  nextLoad: (url: string, context: object) => Promise<unknown>,
): Promise<{ format: string; source: string; shortCircuit: boolean }>
