import { installBinding } from './binding'
import { globalSlot } from './global'
import { type BindingResolve, createProvide, MISSING, type ProvideFn, type Registry, resolveInRegistry } from './registry'

export interface Container {
  providers: Registry
  provide: ProvideFn
}

/** A registry and its `provide`, for code that owns a request lifecycle: one per request under SSR. */
export const createContainer = (): Container => {
  const providers: Registry = new Map()
  return { providers, provide: createProvide(() => providers) }
}

const state = globalSlot<{ active?: Container | undefined }>('dowel.active.v1', () => ({}))

export const activeProviders = () => state.active?.providers

export const containerResolve: BindingResolve = (token, required) => {
  const providers = activeProviders()
  if (providers) return resolveInRegistry(providers, token)
  if (!required) return MISSING
  throw new Error(`[dowel]: no active container — resolve inside runInContainer(container, fn), which ends when its callback returns.`)
}

/**
 * Binds `container` for a **synchronous** callback. The binding ends when `fn` returns, so a resolve after an
 * `await` inside `fn` is already outside it.
 */
export const runInContainer = <T>(container: Container, fn: () => T) => {
  // here and not in `createContainer`: with one framework binding installed, its own error message gets through
  installBinding({ hint: 'container: inside runInContainer(container, fn)', resolve: containerResolve, last: true })
  const previous = state.active
  state.active = container
  try {
    return fn()
  } finally {
    state.active = previous
  }
}
