import { useEffect, useRef } from 'react'

/** Capture the current lifetime before awaiting work so cleanup can invalidate it. */
export function useComponentLifetime() {
  const lifetimeRef = useRef<{ active: boolean }>(null)

  useEffect(() => {
    const lifetime = { active: true }
    lifetimeRef.current = lifetime

    return () => {
      lifetime.active = false
    }
  }, [])

  return lifetimeRef
}
