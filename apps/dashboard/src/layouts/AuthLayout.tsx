import type { ReactNode } from "react";
import { Brand, Credit } from "../components/Brand";
import styles from "./AuthLayout.module.css";

export interface AuthLayoutProps {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/** Centered card on a quiet background; no sidebar. Always carries the "Based on OpenModmail" credit. */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={styles.brand}>
          <Brand />
        </div>
        <div className={styles.card}>
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          <div className={styles.body}>{children}</div>
        </div>
        {footer && <div className={styles.footer}>{footer}</div>}
      </main>
      <div className={styles.credit}>
        <Credit />
      </div>
    </div>
  );
}
