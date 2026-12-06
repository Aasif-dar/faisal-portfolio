"use client";

import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { Reorder, useDragControls } from "framer-motion";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * A vertical list the user can reorder by dragging a handle, or with the
 * up/down buttons (keyboard and single-pointer alternative to dragging).
 * Items are identified by string ids.
 */
export function ReorderList<T>({
  items,
  getId,
  onChange,
  renderItem,
  label,
  className,
}: {
  items: T[];
  getId: (item: T) => string;
  onChange: (items: T[]) => void;
  renderItem: (item: T, index: number) => ReactNode;
  /** Name of one item, for the button labels, e.g. (item) => item.title. */
  label: (item: T) => string;
  className?: string;
}) {
  const ids = items.map(getId);
  const byId = new Map(items.map((item) => [getId(item), item]));

  function move(from: number, to: number) {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  }

  return (
    <Reorder.Group
      as="ol"
      axis="y"
      values={ids}
      onReorder={(order: string[]) => onChange(order.map((id) => byId.get(id)!))}
      className={cn("divide-y divide-ink/8", className)}
    >
      {items.map((item, index) => (
        <Row
          key={getId(item)}
          id={getId(item)}
          index={index}
          count={items.length}
          label={label(item)}
          onMove={(to) => move(index, to)}
        >
          {renderItem(item, index)}
        </Row>
      ))}
    </Reorder.Group>
  );
}

function Row({
  id,
  index,
  count,
  label,
  onMove,
  children,
}: {
  id: string;
  index: number;
  count: number;
  label: string;
  onMove: (to: number) => void;
  children: ReactNode;
}) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      as="li"
      value={id}
      dragListener={false}
      dragControls={controls}
      className="relative flex items-center gap-2 bg-sheet px-2 py-2.5 sm:gap-3 sm:px-3"
      whileDrag={{ boxShadow: "0 18px 40px -18px rgb(17 17 16 / 0.35)", scale: 1.01 }}
    >
      <button
        type="button"
        aria-label={`Drag to move ${label}`}
        onPointerDown={(event) => controls.start(event)}
        className="grid h-9 w-7 shrink-0 cursor-grab touch-none place-items-center rounded-md text-graphite hover:bg-ink/5 hover:text-ink active:cursor-grabbing sm:w-9"
        tabIndex={-1}
      >
        <GripVertical className="size-4" aria-hidden />
      </button>
      <span className="hidden w-6 shrink-0 text-right text-[0.8125rem] text-graphite tabular sm:block">{index + 1}</span>
      <div className="min-w-0 flex-1">{children}</div>
      <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
        <Button type="button" variant="ghost" size="icon-sm" disabled={index === 0} onClick={() => onMove(index - 1)} aria-label={`Move ${label} up`}>
          <ArrowUp aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={index === count - 1}
          onClick={() => onMove(index + 1)}
          aria-label={`Move ${label} down`}
        >
          <ArrowDown aria-hidden />
        </Button>
      </div>
    </Reorder.Item>
  );
}
