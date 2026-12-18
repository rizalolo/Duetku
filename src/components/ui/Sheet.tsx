import { type ReactNode, useEffect } from 'react'
import { X } from 'lucide-react'

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  /** Area menempel di bawah (mis. tombol Simpan) — tetap terlihat saat isi di-scroll */
  footer?: ReactNode
}

export function Sheet({ open, onClose, title, children, footer }: SheetProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-[#06130f]/60" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={title} className="relative w-full sm:max-w-md bg-surface rounded-t-[24px] sm:rounded-[24px] border-2 border-b-0 sm:border-b-2 border-border max-h-[94dvh] flex flex-col">
        <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
          <span className="w-10 h-1 rounded-full bg-border" />
        </div>
        <div className="flex items-center justify-between px-5 pt-2 pb-3">
          <h2 className="font-bold text-xl truncate">{title}</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text p-1 -mr-1" aria-label="Tutup">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-5 pb-5 overflow-y-auto flex-1">{children}</div>
        {footer && <div className="px-5 pt-3 pb-5 safe-bottom bg-surface rounded-b-[24px]">{footer}</div>}
      </div>
    </div>
  )
}
