export function FormFeedback({
  state,
}: {
  state: { error?: string; success?: string } | null;
}) {
  if (!state?.error && !state?.success) return null;

  return (
    <p
      role={state.error ? "alert" : "status"}
      className={
        state.error
          ? "text-sm text-destructive"
          : "text-sm font-medium text-primary"
      }
    >
      {state.error || state.success}
    </p>
  );
}
