import * as React from "react"

export type ElementPosition = {
  x: number
  y: number
  width: number
  height: number
}

export function usePosition() {
  const elementRef = React.useRef<HTMLDivElement>(null)
  const [element, setElement] = React.useState<HTMLDivElement | null>(null)
  const [position, setPosition] = React.useState<ElementPosition | null>(null)
  const ref = React.useCallback((node: HTMLDivElement | null) => {
    elementRef.current = node
    setElement(node)
    if (!node) setPosition(null)
  }, [])

  const refresh = React.useCallback(() => {
    const currentElement = elementRef.current
    if (!currentElement) return
    const rect = currentElement.getBoundingClientRect()
    setPosition({
      x: rect.left,
      y: rect.top,
      width: rect.width,
      height: rect.height,
    })
  }, [])

  React.useLayoutEffect(() => {
    if (!element) return

    refresh()
    const resizeObserver = new ResizeObserver(refresh)
    resizeObserver.observe(element)
    window.addEventListener("resize", refresh)
    window.addEventListener("scroll", refresh, true)

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener("resize", refresh)
      window.removeEventListener("scroll", refresh, true)
    }
  }, [element, refresh])

  return { ref, position, refresh }
}
