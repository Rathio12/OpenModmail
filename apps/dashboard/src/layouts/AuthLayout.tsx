/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import type { ReactNode } from "react";
import { Credit } from "../components/Brand";
import styles from "./AuthLayout.module.css";

export interface AuthLayoutProps {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/** One centred column: logo, heading, form. Always carries the credit. */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <img
          src={`${import.meta.env.BASE_URL}logo.svg`}
          alt="OpenModmail"
          width={56}
          height={56}
          className={styles.logo}
        />
        <h1 className={styles.title}>{title}</h1>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        <div className={styles.body}>{children}</div>
        {footer && <div className={styles.footer}>{footer}</div>}
      </main>
      <div className={styles.credit}>
        <Credit />
      </div>
    </div>
  );
}
