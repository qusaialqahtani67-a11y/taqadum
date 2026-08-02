"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="signal-button-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
    >
      {children}
    </button>
  );
}
