/** Parse GuildLink.roleMappings ({ discordRoleId: roleId }) defensively. */
export function parseRoleMappings(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [discordRoleId, roleId] of Object.entries(raw)) {
    if (typeof roleId === "string" && roleId.length > 0) out[discordRoleId] = roleId;
  }
  return out;
}

/** Role ids (OpenModmail Role.id) granted to a member through their Discord roles. */
export function mappedRoleIds(
  mappings: Record<string, string>,
  memberDiscordRoleIds: Iterable<string>,
): string[] {
  const out = new Set<string>();
  for (const id of memberDiscordRoleIds) {
    const roleId = mappings[id];
    if (roleId) out.add(roleId);
  }
  return [...out];
}

/** Union of several permission lists, deduplicated, stable order. */
export function unionPermissions(lists: Iterable<readonly string[]>): string[] {
  const out = new Set<string>();
  for (const list of lists) for (const p of list) out.add(p);
  return [...out];
}

/** Discord role ids that count as staff for a guild (those present in the mappings). */
export const staffDiscordRoleIds = (mappings: Record<string, string>): string[] =>
  Object.keys(mappings);
