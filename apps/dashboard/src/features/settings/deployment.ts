/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

export type DeployTarget = "docker" | "kubernetes";

export interface DeployOptions {
  target: DeployTarget;
  /** Public host name of the dashboard, e.g. modmail.example.com or support.example.org. */
  domain: string;
  https: boolean;
  /** API replicas: the starting count in Docker, the autoscaler minimum in Kubernetes. */
  replicas: number;
  /** Kubernetes autoscaler maximum. */
  maxReplicas: number;
  /** Port the dashboard is published on in Docker. */
  port: number;
  /** Proxies in front of the API that add X-Forwarded-For (TRUST_PROXY). */
  proxyHops: number;
}

export interface DeployFile {
  /** Where to save it, relative to the repository root. */
  path: string;
  content: string;
  note: string;
}

const HOST = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$|^localhost$/;

/** An error message for the first invalid field, or null when the options can be used. */
export function deployError(o: DeployOptions): string | null {
  if (!HOST.test(o.domain.trim().toLowerCase()))
    return "Enter a host name such as modmail.example.com";
  if (!Number.isInteger(o.replicas) || o.replicas < 1 || o.replicas > 20)
    return "Replicas must be a whole number from 1 to 20";
  if (
    o.target === "kubernetes" &&
    (!Number.isInteger(o.maxReplicas) || o.maxReplicas < o.replicas || o.maxReplicas > 50)
  )
    return "Maximum replicas must be at least the minimum, and at most 50";
  if (o.target === "docker" && (!Number.isInteger(o.port) || o.port < 1 || o.port > 65535))
    return "Port must be from 1 to 65535";
  if (!Number.isInteger(o.proxyHops) || o.proxyHops < 0 || o.proxyHops > 5)
    return "Proxies in front must be from 0 to 5";
  return null;
}

export function appUrl(o: DeployOptions): string {
  const host = o.domain.trim().toLowerCase();
  const local = host === "localhost";
  return `${o.https ? "https" : "http"}://${host}${local && o.target === "docker" && o.port !== 80 ? `:${o.port}` : ""}`;
}

function dockerFiles(o: DeployOptions): DeployFile[] {
  const files: DeployFile[] = [
    {
      path: ".env",
      note: "Add these lines to your .env. Keep your existing secrets (SESSION_SECRET, POSTGRES_PASSWORD, DISCORD_TOKEN).",
      content: [
        `APP_URL=${appUrl(o)}`,
        `DASHBOARD_PORT=${o.port}`,
        `API_REPLICAS=${o.replicas}`,
        `TRUST_PROXY=${o.proxyHops}`,
        "",
      ].join("\n"),
    },
  ];
  if (o.replicas > 1)
    files.push({
      path: "docker-compose.scale.yml",
      note: "Already in the repository. Start with: docker compose -f docker-compose.yml -f docker-compose.scale.yml up -d --build",
      content: [
        "services:",
        "  api:",
        "    deploy:",
        "      replicas: ${API_REPLICAS:-3}",
        "",
      ].join("\n"),
    });
  return files;
}

function kubernetesFiles(o: DeployOptions): DeployFile[] {
  const host = o.domain.trim().toLowerCase();
  const ingressPatch = [
    "- op: replace",
    "  path: /spec/rules/0/host",
    `  value: ${host}`,
    "- op: replace",
    "  path: /spec/tls/0/hosts/0",
    `  value: ${host}`,
  ]
    .map((l) => `        ${l}`)
    .join("\n");
  return [
    {
      path: `infrastructure/kubernetes/overlays/${host.replace(/[^a-z0-9]+/g, "-")}/kustomization.yaml`,
      note: "Save this next to your own copy of the base, then apply with: kubectl apply -k <this folder>. Set the image names in the base first.",
      content: [
        "apiVersion: kustomize.config.k8s.io/v1beta1",
        "kind: Kustomization",
        "resources:",
        "  - ../../base",
        "patches:",
        "  - target: { kind: ConfigMap, name: openmodmail-config }",
        "    patch: |-",
        "      - op: replace",
        "        path: /data/APP_URL",
        `        value: ${appUrl(o)}`,
        "      - op: replace",
        "        path: /data/TRUST_PROXY",
        `        value: "${o.proxyHops}"`,
        "  - target: { kind: Ingress }",
        "    patch: |-",
        ingressPatch,
        "  - target: { kind: HorizontalPodAutoscaler, name: api }",
        "    patch: |-",
        "      - op: replace",
        "        path: /spec/minReplicas",
        `        value: ${o.replicas}`,
        "      - op: replace",
        "        path: /spec/maxReplicas",
        `        value: ${o.maxReplicas}`,
        "",
      ].join("\n"),
    },
  ];
}

/** The files for the chosen setup. Secrets are never generated: the page only changes sizing and addresses. */
export function generateDeployment(o: DeployOptions): DeployFile[] {
  return o.target === "docker" ? dockerFiles(o) : kubernetesFiles(o);
}
