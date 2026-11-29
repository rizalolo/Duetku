import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  children: ReactNode
}

const variants = {
  primary: 'bg-brand text-white font-bold border-2 border-border shadow-[0_3px_0_var(--color-ol)] active:translate-y-[2px] active:shadow-none hover:brightness-110',
  secondary: 'bg-surface-raised border-2 border-border font-semibold hover:bg-surface',
  ghost: 'hover:bg-surface-raised',
  danger: 'bg-expense-soft text-expense font-semibold border-2 border-expense/50 hover:brightness-110',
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
