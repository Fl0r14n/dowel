import { declaredToBindings, inject } from './binding'
import { type Accessor, declareDefault } from './registry'
import { assertToken, type ProviderToken } from './token'

export interface DowelFn {
  /** Declares the default and returns the accessor. A string token takes its type from the factory. */
  <T>(token: string, factory: () => T): Accessor<T>
  /** Declares the default and returns the accessor. The factory has to answer all of the token's type. */
  <T>(token: ProviderToken<T>, factory: () => NoInfer<T>): Accessor<T>
  /** No default: the accessor throws unless something provided the token. */
  <T>(token: ProviderToken<T>): Accessor<T>
  /** No default, and absence is an answer the caller can live with. */
  optional: <T>(token: ProviderToken<T>) => Accessor<T | undefined>
}

/**
 * Declares how a token resolves and hands back its accessor. Call it at module scope, once per token.
 *
 * @example
 * ```ts
 * export const injectLogger = dowel(Logger, () => new ConsoleLogger())
 * ```
 */
export const dowel: DowelFn = Object.assign(
  <T>(token: ProviderToken<T>, factory?: () => T): Accessor<T> => {
    assertToken(token, 'dowel')
    if (factory) {
      declareDefault(token, factory)
      declaredToBindings(token, factory)
    }
    return () => inject(token)
  },
  {
    optional: <T>(token: ProviderToken<T>): Accessor<T | undefined> => {
      assertToken(token, 'dowel')
      return () => inject.optional<T>(token)
    }
  }
)
