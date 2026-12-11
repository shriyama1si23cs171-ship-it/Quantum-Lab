import { useEffect, useRef, useCallback } from 'react'

/**
 * Polls a callback at the given interval (ms).
 * Stops polling when the component unmounts or when `active` is false.
 */
export function usePolling(callback: () => void, interval: number, active: boolean) {
  const savedCallback = useRef(callback)

  useEffect(() => {
    savedCallback.current = callback
  }, [callback])

  useEffect(() => {
    if (!active) return
    const tick = () => savedCallback.current()
    tick()
    const id = setInterval(tick, interval)
    return () => clearInterval(id)
  }, [interval, active])
}
