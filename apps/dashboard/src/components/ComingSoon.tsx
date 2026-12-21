import { EmptyState } from "@openmodmail/ui";
import { Construction } from "lucide-react";

/** Used by placeholder pages. Replace the whole page file when implementing the real thing. */
export function ComingSoon({ what }: { what: string }) {
  return (
    <EmptyState
      icon={<Construction size={20} />}
      title="Coming soon"
      description={`${what} isn’t built yet.`}
    />
  );
}
