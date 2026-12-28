export interface AbstractType<T> {
  prototype: T
  name: string
}

export interface Type<T> {
  new (...args: any[]): T
  name: string
}

export type ProviderToken<T> = Type<T> | AbstractType<T> | string

// for messages only: a minifier rewrites `name`, so two tokens can both report `b`
export const tokenName = <T>(token: ProviderToken<T>) => (typeof token === 'string' ? token : token.name) || '<anonymous>'

export const assertToken = <T>(token: ProviderToken<T>, operation: 'inject' | 'provide' | 'dowel') => {
  if (token) return
  const received = token === '' ? 'an empty string' : String(token)
  throw new Error(`[dowel]: ${operation} was given ${received} as its token — usually a circular import.`)
}
