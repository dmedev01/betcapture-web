import Image from 'next/image'
import type { OperatorConfig } from '@/lib/operators'
import { cn } from '@/lib/utils'

/** Official operator artwork is drawn for light backgrounds, so it always sits on a white chip. */
export function OperatorLogo({
  operator,
  className,
  printed = false,
}: {
  operator: OperatorConfig
  className?: string
  printed?: boolean
}) {
  const { src, width, height } = operator.logo
  return (
    <span className={cn('flex shrink-0 items-center justify-center rounded-md bg-card p-1', printed && 'bg-transparent p-0', className)}>
      <Image
        src={src}
        alt={operator.name}
        width={width}
        height={height}
        className={cn('h-full w-auto object-contain', printed && 'grayscale contrast-150')}
        priority
      />
    </span>
  )
}
