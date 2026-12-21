import type { ReactNode } from "react";
import { cx } from "@openmodmail/ui";
import styles from "./shared.module.css";

/** Inline notice box. `role="status"` for info, `alert` for danger. */
export function Callout({
  tone = "info",
  icon,
  children,
}: {
  tone?: "info" | "warn" | "ok" | "danger";
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cx(
        styles.callout,
        tone === "warn" && styles.calloutWarn,
        tone === "ok" && styles.calloutOk,
        tone === "danger" && styles.calloutDanger,
      )}
    >
      {icon}
      <div>{children}</div>
    </div>
  );
}
