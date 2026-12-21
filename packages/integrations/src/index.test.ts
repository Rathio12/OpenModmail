import { describe, expect, it } from "vitest";
import {
  getIntegration,
  integrationAllowsScope,
  listIntegrations,
  registerIntegration,
  toConnectionState,
} from "./index";

describe("integrations registry", () => {
  it("ships discord, http-api and webhooks", () => {
    expect(
      listIntegrations()
        .map((i) => i.id)
        .sort(),
    ).toEqual(["discord", "http-api", "webhooks"]);
  });
  it("only allows declared scopes", () => {
    expect(integrationAllowsScope("http-api", "tickets.read")).toBe(true);
    expect(integrationAllowsScope("http-api", "settings.manage")).toBe(false);
    expect(integrationAllowsScope("unknown", "tickets.read")).toBe(false);
  });
  it("rejects duplicate ids, bad ids and unknown scopes", () => {
    const base = {
      name: "x",
      description: "x",
      auth: { kind: "api-key" as const },
      scopes: [],
      events: [],
      config: [],
    };
    expect(() => registerIntegration({ ...base, id: "discord" })).toThrow(/already/);
    expect(() => registerIntegration({ ...base, id: "Bad Id" })).toThrow(/Invalid/);
    expect(() => registerIntegration({ ...base, id: "ok-id", scopes: ["nope" as never] })).toThrow(
      /unknown scope/,
    );
    expect(getIntegration("ok-id")).toBeUndefined();
  });
  it("derives connection state safely", () => {
    expect(toConnectionState("CONNECTED", false)).toBe("NOT_CONFIGURED");
    expect(toConnectionState("CONNECTED", true)).toBe("CONNECTED");
    expect(toConnectionState("weird", true)).toBe("DISCONNECTED");
  });
});
