import { cn } from '@/lib/utils'
import { forwardRef, HTMLAttributes } from 'react'

export interface ContainerProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * The HTML element to render as
   * @default 'div'
   */
  as?: 'div' | 'section' | 'main' | 'article'
}

/**
 * A responsive container component with consistent max-width and padding.
 * Follows the design system: max-w-7xl with responsive horizontal padding.
 */
const Container = forwardRef<HTMLDivElement, ContainerProps>(
  ({ className, as: Component = 'div', children, ...props }, ref) => {
    return (
      <Component
        ref={ref}
        className={cn('mx-auto max-w-7xl px-4 sm:px-6 lg:px-8', className)}
        {...props}
      >
        {children}
      </Component>
    )
  }
)
Container.displayName = 'Container'

export { Container }
