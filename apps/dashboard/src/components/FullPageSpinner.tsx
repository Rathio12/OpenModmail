import { Spinner } from "@openmodmail/ui";

export function FullPageSpinner() {
  return (
    <div style={{ display: "grid", placeItems: "center", minHeight: "100%", height: "100vh" }}>
      <Spinner size="lg" label="Loading" />
    </div>
  );
}
