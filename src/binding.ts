import { globalSlot } from './global'
import { type BindingResolve, createInject, declaredDefaults, type InjectFn, MISSING } from './registry'
import type { ProviderToken } from './token'

/** Called for every declared default. Only a binding whose framework has its own DI implements this, as angular's does. */
export type BindingRegister = <T>(token: ProviderToken<T>, factory: () => T) => void

export interface Binding {
  hint: string
  resolve: BindingResolve
  register?: BindingRegister
  /** Asked after every other binding, whatever order they were installed in. */
  last?: boolean
}

const state = globalSlot<{ installed: Binding[] }>('dowel.bindings.v1', () => ({ installed: [] }))

/** Called by a binding at module scope. Installing the same `resolve` again does nothing. */
export const installBinding = (binding: Binding) => {
  if (state.installed.some(installed => installed.resolve === binding.resolve)) return
  state.installed.push(binding)
  // declarations run in framework-free code, so they can land either side of this
  if (binding.register) for (const [token, factory] of declaredDefaults()) binding.register(token, factory)
}

export const declaredToBindings = <T>(token: ProviderToken<T>, factory: () => T) => {
  for (const binding of state.installed) binding.register?.(token, factory)
}

// only for a token every binding missed: asked with `required`, one without a registry throws, and one with it answers `MISSING`
const hasRegistry = (binding: Binding, token: ProviderToken<unknown>) => {
  try {
    binding.resolve(token, true)
    return true
  } catch {
    return false
  }
}

const ambientResolve: BindingResolve = (token, required) => {
  const { installed } = state
  const only = (installed.length === 1 && installed[0]) || undefined
  // one binding is the normal case, and then its own message is the one worth reading
  if (only) return only.resolve(token, required)
  const inOrder = [...installed.filter(binding => !binding.last), ...installed.filter(binding => binding.last)]
  for (const binding of inOrder) {
    const value = binding.resolve(token, false)
    if (value !== MISSING) return value
  }
  if (!required || inOrder.some(binding => hasRegistry(binding, token))) return MISSING
  throw new Error(
    // deduped, since two copies of the package install each binding twice, and both must stay
    (installed.length && `[dowel]: no active registry. Installed: ${[...new Set(installed.map(binding => binding.hint))].join('; ')}.`) ||
      `[dowel]: no binding installed — the app must import dowel-di/vue, dowel-di/react or dowel-di/angular.`
  )
}

/** Resolves through whichever binding the app installed, so a library calls it without choosing a framework. */
export const inject: InjectFn = createInject(ambientResolve)
