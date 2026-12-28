import * as React from 'react'
import { createContext, createElement, type ReactNode, use } from 'react'
import { installBinding } from '../binding'
import { activeProviders, type Container } from '../container'
import { type BindingResolve, createInject, type InjectFn, MISSING, resolveInRegistry } from '../registry'

export { type Container, createContainer, runInContainer } from '../container'

const ContainerContext = createContext<Container | undefined>(undefined)

export interface ContainerProviderProps {
  container: Container
  children?: ReactNode
}

/** Puts a container on context, for every accessor called while the tree under it renders. */
export const ContainerProvider = ({ container, children }: ContainerProviderProps): ReactNode =>
  createElement(ContainerContext.Provider, { value: container }, children)

// `null` where react has never rendered, and `use` would log "Invalid hook call" there; read so that a rename means "try anyway"
const dispatcher = (React as unknown as Record<string, { H?: unknown } | undefined>)
  .__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE

// `use`, not `useContext`: an accessor may be called in a branch or a nested function, where a hook may not
const renderContainer = () => {
  if (dispatcher && dispatcher.H === null) return undefined
  try {
    return use(ContainerContext)
  } catch {
    return undefined
  }
}

export const reactResolve: BindingResolve = (token, required) => {
  const providers = renderContainer()?.providers || activeProviders()
  if (providers) return resolveInRegistry(providers, token)
  if (!required) return MISSING
  throw new Error(`[dowel]: no active container — wrap the tree in <ContainerProvider>, or resolve inside runInContainer(container, fn).`)
}

/** One door: the container off context during render, the one `runInContainer` bound anywhere else. */
export const inject: InjectFn = createInject(reactResolve)

installBinding({ hint: 'react: during render under <ContainerProvider>, or inside runInContainer', resolve: reactResolve })
