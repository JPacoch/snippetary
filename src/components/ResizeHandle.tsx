import { useRef, useState } from "react";

interface ResizeHandleProps {
  orientation: "vertical" | "horizontal";
  ariaLabel: string;
  value: number;
  min: number;
  max: number;
  invert?: boolean;
  onResize: (nextValue: number) => void;
  onReset: () => void;
  onDraggingChange?: (dragging: boolean) => void;
}

export function ResizeHandle({
  orientation,
  ariaLabel,
  value,
  min,
  max,
  invert = false,
  onResize,
  onReset,
  onDraggingChange,
}: ResizeHandleProps) {
  const [dragging, setDragging] = useState(false);
  const startPosRef = useRef(0);
  const startValRef = useRef(value);

  const clamp = (v: number) => Math.max(min, Math.min(max, Math.round(v)));
  const isVertical = orientation === "vertical";

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation={orientation}
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      title={`${ariaLabel} (drag to resize, double-click to reset)`}
      onDoubleClick={onReset}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        startPosRef.current = isVertical ? e.clientX : e.clientY;
        startValRef.current = value;
        setDragging(true);
        onDraggingChange?.(true);
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const current = isVertical ? e.clientX : e.clientY;
        const delta = (current - startPosRef.current) * (invert ? -1 : 1);
        onResize(clamp(startValRef.current + delta));
      }}
      onPointerUp={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        setDragging(false);
        onDraggingChange?.(false);
      }}
      onPointerCancel={() => {
        setDragging(false);
        onDraggingChange?.(false);
      }}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 32 : 12;
        if (isVertical) {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            onResize(clamp(value + (invert ? -step : step)));
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            onResize(clamp(value + (invert ? step : -step)));
          }
        } else {
          if (e.key === "ArrowUp") {
            e.preventDefault();
            onResize(clamp(value + (invert ? step : -step)));
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            onResize(clamp(value + (invert ? -step : step)));
          }
        }
        if (e.key === "Home") {
          e.preventDefault();
          onResize(min);
        } else if (e.key === "End") {
          e.preventDefault();
          onResize(max);
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onReset();
        }
      }}
      className={`group relative shrink-0 z-20 outline-none select-none ${
        isVertical
          ? "w-[5px] -mx-[2px] h-full cursor-col-resize"
          : "h-[5px] -my-[2px] w-full cursor-row-resize"
      }`}
    >
      <span
        className={`absolute block transition-colors duration-150 ${
          isVertical
            ? "left-1/2 -translate-x-1/2 top-0 bottom-0 w-[2px]"
            : "top-1/2 -translate-y-1/2 left-0 right-0 h-[2px]"
        } ${
          dragging
            ? "bg-[var(--accent)]"
            : "bg-transparent group-hover:bg-[var(--accent)]/60 group-focus-visible:bg-[var(--accent)]"
        }`}
      />
    </div>
  );
}
