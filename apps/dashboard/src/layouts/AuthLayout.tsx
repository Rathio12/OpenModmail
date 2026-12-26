/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import type { ReactNode } from "react";
import { Brand, Credit } from "../components/Brand";
import styles from "./AuthLayout.module.css";

export interface AuthLayoutProps {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/** Circular postmark. The ring text is drawn on a path so it stays sharp at any size. */
function Postmark() {
  return (
    <svg className={styles.postmark} viewBox="0 0 360 240" aria-hidden="true">
      <defs>
        <path id="pm-ring" d="M120 120 m-86 0 a86 86 0 1 1 172 0 a86 86 0 1 1 -172 0" />
      </defs>
      <circle cx="120" cy="120" r="112" fill="none" stroke="currentColor" strokeWidth="3" />
      <circle cx="120" cy="120" r="64" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <text className={styles.ringText} fill="currentColor">
        <textPath href="#pm-ring" startOffset="0" textLength="534" lengthAdjust="spacing">
          STAFF DESK · REPLIES SENT · STAFF DESK · REPLIES SENT ·
        </textPath>
      </text>
      <text x="120" y="116" textAnchor="middle" className={styles.markWord} fill="currentColor">
        MODMAIL
      </text>
      <text x="120" y="138" textAnchor="middle" className={styles.markSub} fill="currentColor">
        OPEN
      </text>
      <path
        className={styles.waves}
        d="M190 92 q15 -12 30 0 t30 0 t30 0 t30 0 t30 0 M190 116 q15 -12 30 0 t30 0 t30 0 t30 0 t30 0 M190 140 q15 -12 30 0 t30 0 t30 0 t30 0 t30 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
      />
    </svg>
  );
}

/** Split screen: ink panel with the postmark on the left, the form on the right. Always carries the credit. */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className={styles.page}>
      <aside className={styles.side}>
        <Postmark />
        <p className={styles.sideCopy}>
          Member DMs arrive here. Your team answers them from one inbox.
        </p>
      </aside>
      <div className={styles.panel}>
        <main className={styles.main}>
          <div className={styles.brand}>
            <Brand />
          </div>
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          <div className={styles.body}>{children}</div>
          {footer && <div className={styles.footer}>{footer}</div>}
        </main>
        <div className={styles.credit}>
          <Credit />
        </div>
      </div>
    </div>
  );
}
