export type SearchParams = Record<string, string | string[] | undefined>;

export function getSearchParam(
  searchParams: SearchParams,
  key: string
): string | undefined {
  const value = searchParams[key];
  return Array.isArray(value) ? value[0] : value;
}

export function feedbackPath(
  pathname: string,
  feedback: { error?: string; success?: string },
  extras: Record<string, string | undefined> = {}
) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(extras)) {
    if (value) {
      params.set(key, value);
    }
  }

  if (feedback.error) {
    params.set("error", feedback.error);
  }

  if (feedback.success) {
    params.set("success", feedback.success);
  }

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}
