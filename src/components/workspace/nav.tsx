"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ellipsis } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { sections, type Section } from "./sections";

function useActive() {
  const pathname = usePathname();
  return (item: Section) => {
    const { href } = sections[item];
    return href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(href + "/");
  };
}

/** Left sidebar links: an icon rail on tablets, labelled on desktop. */
export function SidebarNav({ items }: { items: Section[] }) {
  const isActive = useActive();
  return (
    <nav aria-label="Registry navigation" className="flex flex-col gap-1">
      {items.map((item) => {
        const { href, label, icon: Icon } = sections[item];
        const active = isActive(item);
        return (
          <Link
            key={item}
            href={href}
            prefetch={false}
            title={label}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex h-10 items-center justify-center gap-3 rounded-lg text-sm font-medium outline-none transition-[background-color,color,transform] duration-150 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring active:scale-[.98] lg:justify-start lg:px-3 [&_svg]:size-[18px] [&_svg]:shrink-0",
              active && "bg-sidebar-accent text-sidebar-accent-foreground",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-sidebar-primary opacity-0 transition-opacity",
                active && "opacity-100",
              )}
            />
            <Icon
              aria-hidden="true"
              className={cn(active && "text-sidebar-primary")}
            />
            <span className="max-lg:sr-only">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

const bottomSlots = 5;

/** Fixed bottom navigation for phones; extra sections fold into More. */
export function BottomNav({ items }: { items: Section[] }) {
  const isActive = useActive();
  const visible =
    items.length > bottomSlots ? items.slice(0, bottomSlots - 1) : items;
  const overflow = items.slice(visible.length);
  const overflowActive = overflow.some(isActive);
  const slot =
    "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] leading-none font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring active:scale-[.97]";
  const pill = (active: boolean) =>
    cn(
      "grid h-7 w-12 place-items-center rounded-full transition-colors [&_svg]:size-[18px]",
      active ? "bg-sidebar-primary text-sidebar-primary-foreground" : "",
    );

  return (
    <nav
      aria-label="Registry navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-sidebar-border bg-sidebar/95 px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] text-sidebar-foreground backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch gap-1">
        {visible.map((item) => {
          const { href, short, icon: Icon } = sections[item];
          const active = isActive(item);
          return (
            <li key={item} className="flex flex-1">
              <Link
                href={href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={cn(slot, active && "text-sidebar-accent-foreground")}
              >
                <span className={pill(active)}>
                  <Icon aria-hidden="true" />
                </span>
                <span className="max-w-full truncate">{short}</span>
              </Link>
            </li>
          );
        })}
        {overflow.length > 0 && (
          <li className="flex flex-1">
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(
                  slot,
                  overflowActive && "text-sidebar-accent-foreground",
                )}
              >
                <span className={pill(overflowActive)}>
                  <Ellipsis aria-hidden="true" />
                </span>
                More
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                align="end"
                sideOffset={8}
                className="w-52"
              >
                <DropdownMenuGroup>
                  {overflow.map((item) => {
                    const { href, label, icon: Icon } = sections[item];
                    return (
                      <DropdownMenuItem
                        key={item}
                        className="min-h-11 gap-3 px-3"
                        render={
                          <Link
                            href={href}
                            prefetch={false}
                            aria-current={isActive(item) ? "page" : undefined}
                          />
                        }
                      >
                        <Icon aria-hidden="true" />
                        {label}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        )}
      </ul>
    </nav>
  );
}
