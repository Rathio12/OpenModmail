/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import type { ComponentType, CSSProperties } from "react";

/** The OpenModmail icon set, served as one sprite from the dashboard's own origin. */
export type OmIconName =
  | "logo"
  | "mail"
  | "open"
  | "close"
  | "reply"
  | "anon"
  | "note"
  | "edit"
  | "delete"
  | "claim"
  | "user"
  | "mod"
  | "block"
  | "alert"
  | "priority"
  | "snooze"
  | "tag"
  | "log"
  | "attach"
  | "search"
  | "settings"
  | "yes"
  | "no";

export interface OmIconProps {
  size?: number | string;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}

const STYLE: CSSProperties = {
  color: "inherit",
  flexShrink: 0,
  ["--om-accent" as string]: "var(--accent-solid)",
};

export function OmIcon({
  name,
  size = 16,
  className,
  ...rest
}: OmIconProps & { name: OmIconName }) {
  return (
    <svg
      width={size}
      height={size}
      className={className}
      style={STYLE}
      aria-hidden="true"
      {...rest}
    >
      <use href={`${import.meta.env.BASE_URL}icons.svg#${name}`} />
    </svg>
  );
}

/** Same call shape as a lucide icon, so it can sit in lists of icons such as the navigation. */
export const omIcon = (name: OmIconName): ComponentType<OmIconProps> =>
  function NamedOmIcon(props) {
    return <OmIcon name={name} {...props} />;
  };
