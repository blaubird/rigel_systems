type ActionFeedbackProps = {
  error?: string;
  success?: string;
};

export function ActionFeedback({ error, success }: ActionFeedbackProps) {
  if (!error && !success) {
    return null;
  }

  const errorLines = error
    ?.split("|")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div
      className={
        error
          ? "rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
          : "rounded-lg border border-border bg-muted p-3 text-sm text-foreground"
      }
    >
      {errorLines && errorLines.length > 1 ? (
        <div className="flex flex-col gap-2">
          <p>{errorLines[0]}</p>
          <ul className="list-disc pl-5">
            {errorLines.slice(1).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ) : (
        (error ?? success)
      )}
    </div>
  );
}
