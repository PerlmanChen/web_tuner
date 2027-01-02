// 來源：https://ui.shadcn.com/r/styles/new-york-v4/input.json（MIT），取得日期 2027-01-01。
// 修改：高度改為 44 px 觸控目標（h-tap）；移除 file: 與 data-slot。
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'h-tap w-full min-w-0 rounded-md border border-input bg-input/30 px-3 text-base transition-[color,box-shadow] outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50',
        'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
        'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
        className,
      )}
      {...props}
    />
  )
}
