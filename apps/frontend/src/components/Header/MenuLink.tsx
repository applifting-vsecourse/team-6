import type { ReactNode } from "react"
import { Link, type LinkProps } from "@tanstack/react-router"
import { ChevronRight } from "lucide-react"

import { MENU_DOT, MENU_ROW } from "@/components/Header/menuRow"
import { SheetClose } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

/** One row of a menu list: a dot, the label and a chevron. Closes the menu. */
export function MenuLink({
  children,
  isNav = false,
  ...props
}: LinkProps & { children: ReactNode; isNav?: boolean }) {
  return (
    <SheetClose asChild>
      <Link
        activeOptions={{ exact: true }}
        {...props}
        // Only the "Go to" rows show where you are; the data-status attribute is set by the router.
        className={cn(MENU_ROW, isNav && "data-[status=active]:bg-accent")}
      >
        <span
          aria-hidden
          className={cn(MENU_DOT, isNav && "group-data-[status=active]:bg-highlight")}
        />
        <span className="flex-1">{children}</span>
        <ChevronRight
          aria-hidden
          className="size-4 text-muted-foreground"
        />
      </Link>
    </SheetClose>
  )
}
