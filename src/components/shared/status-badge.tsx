import { Badge } from "@/components/ui/badge";

export function StatusBadge({ value }: { value: string | null | undefined }) {
  if (!value) {
    return <Badge variant="outline">None</Badge>;
  }

  return <Badge variant="secondary">{value.replaceAll("_", " ")}</Badge>;
}
