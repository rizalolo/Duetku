import type { LucideIcon } from 'lucide-react'
import { Celi, type CeliMood } from './Celi'

interface EmptyStateProps {
  icon?: LucideIcon // dipertahankan agar pemanggil lama tidak berubah; tampilan memakai Celi
  title: string
  description: string
  action?: React.ReactNode
  mood?: CeliMood
}

export function EmptyState({ title, description, action, mood = 'smile' }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center text-center py-8 px-6 bg-surface rounded-[20px] card-shadow border-2 border-border">
      <Celi mood={mood} size={112} className="mb-2" />
      <h3 className="font-bold text-lg mb-1">{title}</h3>
      <p className="text-sm text-text-muted max-w-xs mb-5">{description}</p>
      {action}
    </div>
  )
}
