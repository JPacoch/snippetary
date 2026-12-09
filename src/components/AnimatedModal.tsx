import { useEffect, useState, type ReactNode } from "react";

interface AnimatedModalProps {
  open: boolean;
  onClose: () => void;
  align?: "top" | "center";
  ariaLabel: string;
  maxWidthClass?: string;
  overflowVisible?: boolean;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  children: ReactNode;
}

export function AnimatedModal({
  open,
  onClose,
  align = "top",
  ariaLabel,
  maxWidthClass = "max-w-[560px]",
  overflowVisible = false,
  onKeyDown,
  children,
}: AnimatedModalProps) {
  const [rendered, setRendered] = useState(open);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setClosing(false);
    } else if (rendered) {
      setClosing(true);
      const timer = window.setTimeout(() => {
        setRendered(false);
        setClosing(false);
      }, 145);
      return () => window.clearTimeout(timer);
    }
  }, [open, rendered]);

  if (!rendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-center px-4 bg-black/45 backdrop-blur-[3px] ${
        align === "top" ? "items-start pt-[13vh]" : "items-center"
      } ${closing ? "anim-backdrop-out" : "anim-backdrop-in"}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        onKeyDown={onKeyDown}
        className={`glass-modal w-full ${maxWidthClass} rounded-xl ${
          overflowVisible ? "overflow-visible" : "overflow-hidden"
        } flex flex-col ${
          closing ? "anim-modal-out" : "anim-modal-in"
        }`}
      >
        {children}
      </div>
    </div>
  );
}
