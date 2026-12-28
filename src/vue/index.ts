import { type App, hasInjectionContext, inject as vueInject, type InjectionKey } from 'vue'
import { installBinding } from '../binding'
import {
  type BindingResolve,
  createInject,
  createProvide,
  type InjectFn,
  MISSING,
  type ProvideFn,
  type Registry,
  resolveInRegistry
} from '../registry'

const PROVIDERS = Symbol.for('dowel.providers.v1') as InjectionKey<Registry>

export interface AppProviders {
  /** Under `providers` rather than on the app directly, since `app.provide` is vue's own. */
  provide: ProvideFn
}

declare module 'vue' {
  interface App {
    /** Typed as always present, but only exists after `app.use(createProviders())`. */
    providers: AppProviders
  }
}

export interface ProvidersPlugin {
  install: (app: App) => void
}

/** The plugin to install on the app. It gives the app its registry, and wiring code `app.providers.provide`. */
export const createProviders = (): ProvidersPlugin => ({
  install: (app: App) => {
    // a second install keeps the registry, and with it whatever was provided since the first
    if (app.providers) return
    const providers: Registry = new Map()
    // both are needed: a resolve has a context but no app, and a plugin's `install` the app but no context
    app.provide(PROVIDERS, providers)
    app.providers = { provide: createProvide(() => providers) }
  }
})

export const vueResolve: BindingResolve = (token, required) => {
  const providers = (hasInjectionContext() && vueInject(PROVIDERS, undefined)) || undefined
  if (providers) return resolveInRegistry(providers, token)
  if (!required) return MISSING
  throw new Error(`[dowel]: no provider registry — resolve inside a vue injection context, and app.use(createProviders()) once.`)
}

export const inject: InjectFn = createInject(vueResolve)

// at module scope, not in `createProviders`: a library's resolve must work before bootstrap code has run
installBinding({ hint: 'vue: inside an injection context', resolve: vueResolve })
