import { useCallback, useRef } from "react";

interface CustomSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  valueText?: string;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export function CustomSlider({
  label,
  value,
  min,
  max,
  step = 1,
  valueText,
  onChange,
  disabled = false,
}: CustomSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  const clampAndStep = useCallback(
    (raw: number) => {
      const clamped = Math.max(min, Math.min(max, raw));
      const stepped = Math.round((clamped - min) / step) * step + min;
      return Math.max(min, Math.min(max, stepped));
    },
    [min, max, step],
  );

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const rect = trackRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const ratio = (clientX - rect.left) / rect.width;
      const raw = min + ratio * (max - min);
      onChange(clampAndStep(raw));
    },
    [min, max, clampAndStep, onChange],
  );

  const percent = max > min ? ((value - min) / (max - min)) * 100 : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11.5px]">
        <span className="text-[var(--text-secondary)]">{label}</span>
        <span className="font-mono text-[11px] tabular-nums text-[var(--text-primary)]">
          {valueText ?? `${value}`}
        </span>
      </div>

      <div
        ref={trackRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={valueText ?? `${value}`}
        aria-disabled={disabled}
        onPointerDown={(e) => {
          if (disabled) return;
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (disabled || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          updateFromClientX(e.clientX);
        }}
        onKeyDown={(e) => {
          if (disabled) return;
          const jump = e.shiftKey ? step * 5 : step;
          if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            onChange(clampAndStep(value + jump));
          } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            onChange(clampAndStep(value - jump));
          } else if (e.key === "PageUp") {
            e.preventDefault();
            onChange(clampAndStep(value + step * 5));
          } else if (e.key === "PageDown") {
            e.preventDefault();
            onChange(clampAndStep(value - step * 5));
          } else if (e.key === "Home") {
            e.preventDefault();
            onChange(min);
          } else if (e.key === "End") {
            e.preventDefault();
            onChange(max);
          }
        }}
        className={`group relative h-5 flex items-center select-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50 rounded-md ${
          disabled ? "opacity-45 cursor-not-allowed" : "cursor-pointer"
        }`}
      >
        {/* Rail */}
        <div className="w-full h-1.5 rounded-full bg-[var(--bg-input)] border border-[var(--border-hairline)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--accent)]"
            style={{ width: `${percent}%` }}
          />
        </div>

        {/* Tactile Thumb */}
        <span
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[var(--bg-elevated)] border-2 border-[var(--accent)] shadow-sm group-hover:scale-110 group-active:scale-95 transition-transform duration-120 pointer-events-none"
          style={{ left: `${percent}%` }}
        />
      </div>
    </div>
  );
}
