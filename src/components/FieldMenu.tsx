import { useLayoutEffect, useRef, type ReactNode } from 'react'

type MenuProps = {
  children: ReactNode
  label: string
  onDismiss?: () => void
}

// Keep search in its input. A fixed list moves focus to its current choice.
export function FieldMenu({ children, label, onDismiss }: MenuProps) {
  const menu = useRef<HTMLDivElement>(null)
  const choices = !!onDismiss
  useLayoutEffect(() => {
    const panel = menu.current!
    const field = panel.parentElement!
    const viewport = window.visualViewport
    function position() {
      const box = field.getBoundingClientRect()
      const top = Math.max(
        document.querySelector('header')?.getBoundingClientRect().bottom ?? 0,
        viewport?.offsetTop ?? 0,
      )
      const bottom = viewport ? viewport.offsetTop + viewport.height : innerHeight
      const labelTop = field.closest('.field')?.getBoundingClientRect().top ?? box.top
      const above = labelTop - top - 16
      const below = bottom - box.bottom - 16
      // Keep the menu on the same side while typing narrows the results.
      const up = below < 244 && above > below
      panel.style.setProperty('--label-space', box.top - labelTop + 'px')
      panel.classList.toggle('above', up)
      panel.style.setProperty('--room', Math.max(112, up ? above : below) + 'px')
    }
    position()
    const observer = new ResizeObserver(position)
    observer.observe(field)
    viewport?.addEventListener('resize', position)
    window.addEventListener('resize', position)
    if (choices) {
      const start = panel.querySelector<HTMLElement>('[data-start]')
      start?.focus({ preventScroll: true })
      start?.scrollIntoView({ block: 'nearest' })
    }
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', position)
      viewport?.removeEventListener('resize', position)
    }
  }, [choices])
  useLayoutEffect(() => {
    if (!onDismiss) return
    const field = menu.current!.parentElement!
    function outside(e: Event) {
      if (e.target instanceof Node && !field.contains(e.target)) onDismiss?.()
    }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('focusin', outside)
    }
  }, [onDismiss])
  return (
    <div
      ref={menu}
      className={'field-menu' + (choices ? '' : ' place-list')}
      onMouseDown={(e) => {
        if (!choices) e.preventDefault()
      }}
    >
      {choices ? (
        <dialog
          open
          className="choices"
          aria-label={label}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              menu.current?.parentElement?.querySelector('button')?.focus({ preventScroll: true })
              onDismiss()
            }
          }}
        >
          {children}
        </dialog>
      ) : (
        children
      )}
    </div>
  )
}
