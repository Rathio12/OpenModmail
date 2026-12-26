/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { describe, expect, it } from "vitest";
import { appUrl, deployError, generateDeployment, type DeployOptions } from "./deployment";

const base: DeployOptions = {
  target: "docker",
  domain: "Support.Example.org",
  https: true,
  replicas: 3,
  maxReplicas: 8,
  port: 8080,
  proxyHops: 1,
};

describe("deployment generator", () => {
  it("accepts a normal setup and rejects bad values", () => {
    expect(deployError(base)).toBeNull();
    expect(deployError({ ...base, domain: "not a host" })).toMatch(/host name/);
    expect(deployError({ ...base, replicas: 0 })).toMatch(/Replicas/);
    expect(deployError({ ...base, target: "kubernetes", replicas: 4, maxReplicas: 2 })).toMatch(
      /Maximum/,
    );
    expect(deployError({ ...base, port: 70000 })).toMatch(/Port/);
    expect(deployError({ ...base, domain: "localhost", https: false })).toBeNull();
  });

  it("builds the public address from the host and scheme", () => {
    expect(appUrl(base)).toBe("https://support.example.org");
    expect(appUrl({ ...base, https: false, domain: "localhost" })).toBe("http://localhost:8080");
  });

  it("writes the Docker environment lines and only adds the scale file for several replicas", () => {
    const files = generateDeployment(base);
    expect(files[0]!.content).toContain("APP_URL=https://support.example.org");
    expect(files[0]!.content).toContain("API_REPLICAS=3");
    expect(files).toHaveLength(2);
    expect(generateDeployment({ ...base, replicas: 1 })).toHaveLength(1);
  });

  it("writes a Kustomize overlay for the host, proxy count and autoscaler", () => {
    const [f] = generateDeployment({ ...base, target: "kubernetes", replicas: 2, maxReplicas: 6 });
    expect(f!.path).toBe(
      "infrastructure/kubernetes/overlays/support-example-org/kustomization.yaml",
    );
    expect(f!.content).toContain("value: https://support.example.org");
    expect(f!.content).toContain("value: support.example.org");
    expect(f!.content).toContain("path: /spec/minReplicas\n        value: 2");
    expect(f!.content).toContain("path: /spec/maxReplicas\n        value: 6");
  });
});
