"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  title,
  description,
  children,
  busy = false,
  variant = "dialog",
}: {
  title: string;
  description?: string;
  variant?: "dialog" | "menu" | "sheet";
  children: ReactNode;
  busy?: boolean;
}) {
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      const dialog = content.current;
      if (!dialog) return;
      dialog.style.setProperty("--visible-height", viewport.height + "px");
      dialog.style.setProperty(
        "--visible-bottom",
        Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) + "px",
      );
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, []);
  const previous = useRef<HTMLElement | null>(null);
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-[100] bg-black/40" />
      <DialogPrimitive.Content
        ref={content}
        className={`app-dialog app-dialog-${variant}`}
        {...(!description ? { "aria-describedby": undefined } : {})}
        onOpenAutoFocus={(event) => {
          previous.current = document.activeElement as HTMLElement;
          const field = content.current?.querySelector<HTMLInputElement>("[data-initial-focus]");
          if (field) {
            event.preventDefault();
            field.focus();
            field.select();
          }
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (
            previous.current?.isConnected &&
            !document.querySelector('[role="dialog"][data-state="open"]')
          )
            previous.current.focus({ preventScroll: true });
        }}
        onEscapeKeyDown={(event) => {
          if (busy) event.preventDefault();
        }}
        onInteractOutside={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <div className={variant === "menu" ? "sr-only" : "mb-4 pr-10"}>
          <DialogPrimitive.Title className="font-serif text-2xl text-[#1f2d29]">
            {title}
          </DialogPrimitive.Title>
          {description && (
            <DialogPrimitive.Description className="mt-2 text-sm text-[#68746f]">
              {description}
            </DialogPrimitive.Description>
          )}
        </div>
        {children}
        <DialogPrimitive.Close asChild>
          <Button
            className="icon-button absolute right-2 top-2"
            disabled={busy}
            aria-label="Close dialog"
          >
            <Icon name="close" />
          </Button>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
