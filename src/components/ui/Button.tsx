import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  children: ReactNode
}

const variants = {
  primary: 'bg-brand text-white font-bold shadow-[0_8px_20px_-8px_var(--color-brand)] hover:brightness-110',
  secondary: 'bg-surface-raised border border-border font-semibold hover:bg-surface',
  ghost: 'hover:bg-surface-raised',
  danger: 'bg-expense-soft text-expense font-semibold hover:brightness-110',
}

export function Button({ variant = 'primary', className = '', children, ...props }: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-[15px] transition-colors disabled:opacity-50 disabled:pointer-events-none ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
