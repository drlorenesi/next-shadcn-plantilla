"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { isActive, mainNav } from "@/lib/nav"
import { cn } from "@/lib/utils"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu"

export function MainNav({ className }: { className?: string }) {
  const pathname = usePathname()

  return (
    <NavigationMenu className={className}>
      <NavigationMenuList className="gap-1">
        {mainNav.map((item) =>
          item.items ? (
            <NavigationMenuItem key={item.title}>
              <NavigationMenuTrigger
                className={cn(
                  item.items.some((sub) => isActive(pathname, sub.href))
                    ? "text-foreground"
                    : "text-muted-foreground"
                )}
              >
                {item.title}
              </NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-80 gap-1">
                  {item.items.map((sub) => (
                    <li key={sub.href}>
                      <NavigationMenuLink
                        active={isActive(pathname, sub.href, { exact: true })}
                        closeOnClick
                        render={<Link href={sub.href!} />}
                        className="flex-col items-start gap-0.5 data-active:bg-muted"
                      >
                        <span className="font-medium">{sub.title}</span>
                        {sub.description && (
                          <span className="text-muted-foreground">
                            {sub.description}
                          </span>
                        )}
                      </NavigationMenuLink>
                    </li>
                  ))}
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>
          ) : (
            <NavigationMenuItem key={item.title}>
              <NavigationMenuLink
                active={isActive(pathname, item.href)}
                render={<Link href={item.href!} />}
                className={cn(
                  navigationMenuTriggerStyle(),
                  isActive(pathname, item.href)
                    ? "text-foreground"
                    : "text-muted-foreground"
                )}
              >
                {item.title}
              </NavigationMenuLink>
            </NavigationMenuItem>
          )
        )}
      </NavigationMenuList>
    </NavigationMenu>
  )
}
