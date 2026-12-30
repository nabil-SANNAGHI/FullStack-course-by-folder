// file: examples/5.3/toy/container.mts
// A toy DI container: a table from token to provider, and a cache of singletons.
// A token is a class; a provider is the class to build, with its dependencies listed
// (as tokens) in a static `inject` array, in constructor order.
export type Token<T> = new (...deps: never[]) => T;
export type Provider<T> = Token<T> & { readonly inject?: readonly Token<unknown>[] };

export class Container {
  private readonly providers = new Map<Token<unknown>, Provider<unknown>>();
  private readonly singletons = new Map<Token<unknown>, unknown>();

  register<T>(token: Token<T>, provider: Provider<T>): void {
    this.providers.set(token, provider);
  }

  resolve<T>(token: Token<T>): T {
    return this.build(token, []);
  }

  private build<T>(token: Token<T>, path: readonly string[]): T {
    if (this.singletons.has(token)) return this.singletons.get(token) as T;
    const chain = [...path, token.name].join(" -> ");
    if (path.includes(token.name)) throw new Error(`circular dependency: ${chain}`);
    const provider = this.providers.get(token);
    if (provider === undefined) throw new Error(`no provider for ${chain}`);
    const deps = (provider.inject ?? []).map((dep) =>
      this.build(dep, [...path, token.name]));
    const value = new provider(...(deps as never[])) as T;
    this.singletons.set(token, value);
    return value;
  }
}
