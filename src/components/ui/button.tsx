// 來源：https://ui.shadcn.com/r/styles/new-york-v4/button.json（MIT），取得日期 2027-01-01。
// 修改：import 改為個別的 @radix-ui/react-slot；variants 拆到 button-variants.ts；移除 data-slot。
import { Slot } from '@radix-ui/react-slot'
import type { VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'
import { buttonVariants } from './button-variants'

type Props = ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }

export function Button({ className, variant, size, asChild = false, type, ...props }: Props) {
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      // asChild 時型別由子元素決定；一般按鈕預設 type="button"，避免在 form 中意外送出
      type={asChild ? undefined : (type ?? 'button')}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}
