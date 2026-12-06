export function FormFeedback({
  status,
  message,
}: {
  status: "idle" | "success" | "error";
  message: string;
}) {
  if (!message) return null;

  return (
    <p
      aria-live="polite"
      className={
        status === "error" ? "text-sm text-red-700" : "text-sm text-[#24765c]"
      }
      role={status === "error" ? "alert" : "status"}
    >
      {message}
    </p>
  );
}

export function FormSubmitButton({
  pending,
  children,
}: {
  pending: boolean;
  children: string;
}) {
  return (
    <button
      className="rounded-xl bg-[#1f7057] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#185c47] disabled:cursor-not-allowed disabled:opacity-60"
      disabled={pending}
      type="submit"
    >
      {pending ? "Menyimpan..." : children}
    </button>
  );
}
