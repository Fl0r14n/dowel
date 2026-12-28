// on `globalThis`, not a module-level `let`: two copies of this package in one graph must share it
export const globalSlot = <T extends object>(key: string, create: () => T) => {
  const slots = globalThis as unknown as Record<symbol, T | undefined>
  const slot = Symbol.for(key)
  const existing = slots[slot]
  if (existing) return existing
  const created = create()
  slots[slot] = created
  return created
}
