"use client";

import type { ComponentProps } from "react";

import { Tabs as TabsPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

import { CheckIcon } from "@/components/icons";

function Tabs({
  className,
  ...props
}: ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex flex-col gap-1", className)}
      {...props}
    />
  );
}

function TabsList({
  className,
  ...props
}: ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn("flex w-fit flex-wrap items-center gap-2", className)}
      {...props}
    />
  );
}

/* The brand kit's chip: outlined at rest, blue-tinted with a check when on. */
function TabsTrigger({
  className,
  children,
  ...props
}: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "group inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border border-edge px-3.5 text-[14px] text-t2 transition-[background-color,border-color,color] hover:bg-fill hover:text-t1 data-[state=active]:border-accent-soft data-[state=active]:bg-accent-soft data-[state=active]:pl-2.5 data-[state=active]:font-medium data-[state=active]:text-primary",
        className,
      )}
      {...props}
    >
      <CheckIcon className="hidden size-3.5 group-data-[state=active]:block" />
      {children}
    </TabsPrimitive.Trigger>
  );
}

function TabsContent({
  className,
  ...props
}: ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("outline-none", className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
