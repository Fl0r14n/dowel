import { assertInInjectionContext, inject as ngInject, InjectionToken } from '@angular/core'
import { defineInjectable, registerInjectable } from '@angular/core/primitives/di'
import { type BindingRegister, installBinding } from '../binding'
import { globalSlot } from '../global'
import { type BindingResolve, createInject, type InjectFn, MISSING } from '../registry'
import type { ProviderToken, Type } from '../token'

// entries are never replaced: a token taken before its declaration ran must keep matching what a resolve injects
const minted = globalSlot<Map<string, InjectionToken<any>>>('dowel.angular.tokens.v1', () => new Map())

/**
 * The `InjectionToken` a string token resolves through, angular having no string tokens. Reach for it to override
 * one: `{ provide: angularToken('api-url'), useValue }`.
 */
export const angularToken = <T>(name: string): InjectionToken<T> => {
  const existing = minted.get(name)
  if (existing) return existing
  // no factory here: the default arrives later, as `ɵprov`, by the same path a class token's does
  const token = new InjectionToken<T>(name)
  minted.set(name, token)
  return token
}

const ngTokenFor = <T>(token: ProviderToken<T>): ProviderToken<T> | InjectionToken<T> =>
  (typeof token === 'string' && angularToken<T>(token)) || token

// not a `try` around the resolve itself: a factory default that throws must surface as its own error
const inInjectionContext = () => {
  try {
    assertInInjectionContext(inInjectionContext)
    return true
  } catch {
    return false
  }
}

export const angularResolve: BindingResolve = (token, required) => {
  if (!inInjectionContext()) {
    if (!required) return MISSING
    throw new Error(
      `[dowel]: no provider registry — resolve in an angular injection context, or wrap it in runInInjectionContext(injector, fn).`
    )
  }
  // angular cannot tell a provided `null` from an absent token; everything else survives the round trip
  const value = ngInject(ngTokenFor(token) as never, { optional: true })
  if (value === null || value === undefined) return MISSING
  return value as never
}

/**
 * The declared default becomes the token's own `ɵprov`, which is what `@Injectable({ providedIn: 'root' })` compiles
 * to. A class that already has one keeps it.
 */
export const angularRegister: BindingRegister = (token, factory) => {
  const target = ngTokenFor(token) as Type<unknown> & { ɵprov?: unknown }
  // own, since a subclass sees its parent's; and truthy, since a minted token has an own `undefined`
  if (target.ɵprov && Object.hasOwn(target, 'ɵprov')) return
  registerInjectable(target, defineInjectable({ token: target, providedIn: 'root', factory }))
}

export const inject: InjectFn = createInject(angularResolve)

installBinding({ hint: 'angular: inside an injection context', resolve: angularResolve, register: angularRegister })
