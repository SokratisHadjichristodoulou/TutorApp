"use client";

import { Menu as Base } from "@base-ui/react/menu";
import type { ComponentProps, ReactNode } from "react";

export const Menu = Base.Root;
export const MenuTrigger = Base.Trigger;

export function MenuContent({
  children,
  align = "end",
  side = "bottom",
}: {
  children: ReactNode;
  align?: "start" | "center" | "end";
  side?: "top" | "bottom";
}) {
  return (
    <Base.Portal>
      <Base.Positioner side={side} align={align} sideOffset={6} className="z-50 outline-none">
        <Base.Popup className="menu-popup">{children}</Base.Popup>
      </Base.Positioner>
    </Base.Portal>
  );
}

export function MenuItem({
  danger,
  ...props
}: ComponentProps<typeof Base.Item> & { danger?: boolean }) {
  return <Base.Item className="menu-item" data-danger={danger || undefined} {...props} />;
}

export function MenuLink(props: ComponentProps<typeof Base.LinkItem>) {
  return <Base.LinkItem className="menu-item" closeOnClick {...props} />;
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <div className="menu-label">{children}</div>;
}

export function MenuSeparator() {
  return <Base.Separator className="menu-separator" />;
}
