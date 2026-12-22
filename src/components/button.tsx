import type { ComponentProps } from "react";

/** The bright kind is only for what needs the user. */
export function Button({
  bright = false,
  className = "",
  ...props
}: ComponentProps<"button"> & { bright?: boolean }) {
  const look = bright
    ? "border-active text-active enabled:hover:bg-active/10"
    : "border-control bg-[#0a1a26] enabled:hover:border-muted";
  return (
    <button
      type="button"
      {...props}
      className={`min-h-11 rounded-[10px] border px-4 disabled:cursor-not-allowed disabled:border-line disabled:text-muted ${look} ${className}`}
    />
  );
}
