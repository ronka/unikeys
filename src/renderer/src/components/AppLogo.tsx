import { APPS, type AppId } from '@shared/apps'
import { APP_LOGO_PATHS } from '@shared/app-logos'
import { cn } from '@/lib/utils'

/**
 * A small mark that names an app at a glance: its logo where one is on file,
 * otherwise its initial on a rounded tile of the same size.
 *
 * Drawn in `currentColor` rather than brand colours, so the row reads as one
 * list in both themes (several brand marks are pure black) and an initial sits
 * beside a logo without looking like a missing image. Decorative: the app's
 * name always sits next to it, so it is hidden from assistive tech.
 */
export function AppLogo({ app, className }: { app: AppId; className?: string }): React.JSX.Element {
  const path = APP_LOGO_PATHS[app]
  if (path === null) {
    return (
      <span
        aria-hidden
        className={cn(
          'bg-muted text-muted-foreground inline-flex size-4 shrink-0 items-center justify-center rounded-[4px] text-[10px] leading-none font-semibold',
          className
        )}
      >
        {APPS[app].name.charAt(0).toUpperCase()}
      </span>
    )
  }
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="currentColor"
      className={cn('text-muted-foreground size-4 shrink-0', className)}
    >
      <path d={path} />
    </svg>
  )
}
