"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-full gradient-brand px-6 py-3 font-medium text-white disabled:opacity-60 disabled:cursor-not-allowed"
    >
      {children}
    </button>
  );
}
