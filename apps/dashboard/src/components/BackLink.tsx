import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import styles from "./BackLink.module.css";

/** Icon-only link back to a list. `mobileOnly` hides it on wide screens (master-detail layouts). */
export function BackLink({
  to,
  label,
  mobileOnly,
}: {
  to: string;
  label: string;
  mobileOnly?: boolean;
}) {
  return (
    <Link to={to} aria-label={label} className={mobileOnly ? styles.mobileOnly : styles.link}>
      <ArrowLeft size={18} />
    </Link>
  );
}
