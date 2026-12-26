/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { useMemo, useState } from "react";
import { Copy, Download } from "lucide-react";
import { Button, Card, Field, Input, Select, Switch, useToast } from "@openmodmail/ui";
import { Callout } from "../../components/Callout";
import { Page, PageHeader } from "../../components/PageHeader";
import {
  deployError,
  generateDeployment,
  type DeployFile,
  type DeployOptions,
} from "../../features/settings/deployment";
import styles from "../../components/shared.module.css";

const DOCS = "https://github.com/Rathio12/OpenModmail/blob/main/docs/installation/scaling.md";

function download(file: DeployFile): void {
  const url = URL.createObjectURL(new Blob([file.content], { type: "text/plain" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = file.path.split("/").pop() ?? "file.txt";
  a.click();
  URL.revokeObjectURL(url);
}

function FileCard({ file }: { file: DeployFile }) {
  const { success, error } = useToast();
  const copy = () =>
    void navigator.clipboard
      .writeText(file.content)
      .then(() => success("Copied to the clipboard"))
      .catch(() => error("Could not copy"));
  return (
    <Card
      title={<code className={styles.inlineCode}>{file.path}</code>}
      description={file.note}
      actions={
        <div className={styles.toolbar} style={{ marginBottom: 0 }}>
          <Button size="sm" variant="secondary" leftIcon={<Copy size={14} />} onClick={copy}>
            Copy
          </Button>
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<Download size={14} />}
            onClick={() => download(file)}
          >
            Download
          </Button>
        </div>
      }
    >
      <pre
        tabIndex={0}
        style={{
          margin: 0,
          padding: "var(--space-3)",
          overflow: "auto",
          maxHeight: 320,
          background: "var(--bg-primary)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-md)",
          font: "var(--text-sm) var(--font-mono)",
        }}
      >
        {file.content}
      </pre>
    </Card>
  );
}

export default function DeploymentPage() {
  const [o, setO] = useState<DeployOptions>({
    target: "docker",
    domain: window.location.hostname || "modmail.example.com",
    https: window.location.protocol === "https:",
    replicas: 2,
    maxReplicas: 8,
    port: 8080,
    proxyHops: 1,
  });
  const set = (patch: Partial<DeployOptions>) => setO((cur) => ({ ...cur, ...patch }));
  const num = (v: string) => (v === "" ? Number.NaN : Number(v));
  const error = deployError(o);
  const files = useMemo(() => (error ? [] : generateDeployment(o)), [o, error]);
  const k8s = o.target === "kubernetes";

  return (
    <Page>
      <PageHeader
        title="Deployment"
        description="Generate the settings for your domain and replica count. Nothing is changed on your server from here."
      />
      <div className="stack">
        <Card>
          <div className={styles.form}>
            <div className={styles.formRow}>
              <Field label="Run it on">
                <Select
                  value={o.target}
                  onChange={(e) => set({ target: e.target.value as DeployOptions["target"] })}
                >
                  <option value="docker">Docker Compose</option>
                  <option value="kubernetes">Kubernetes</option>
                </Select>
              </Field>
              <Field label="Domain or subdomain" hint="Where people open the dashboard.">
                <Input value={o.domain} onChange={(e) => set({ domain: e.target.value })} />
              </Field>
            </div>
            <div className={styles.formRow}>
              <Field label={k8s ? "Minimum API replicas" : "API replicas"}>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={Number.isNaN(o.replicas) ? "" : o.replicas}
                  onChange={(e) => set({ replicas: num(e.target.value) })}
                />
              </Field>
              {k8s ? (
                <Field label="Maximum API replicas" hint="The autoscaler never goes above this.">
                  <Input
                    type="number"
                    min={1}
                    max={50}
                    value={Number.isNaN(o.maxReplicas) ? "" : o.maxReplicas}
                    onChange={(e) => set({ maxReplicas: num(e.target.value) })}
                  />
                </Field>
              ) : (
                <Field label="Dashboard port">
                  <Input
                    type="number"
                    min={1}
                    max={65535}
                    value={Number.isNaN(o.port) ? "" : o.port}
                    onChange={(e) => set({ port: num(e.target.value) })}
                  />
                </Field>
              )}
              <Field
                label="Proxies in front"
                hint="Reverse proxies or CDNs before the API, so rate limits see the real address."
              >
                <Input
                  type="number"
                  min={0}
                  max={5}
                  value={Number.isNaN(o.proxyHops) ? "" : o.proxyHops}
                  onChange={(e) => set({ proxyHops: num(e.target.value) })}
                />
              </Field>
            </div>
            <Switch
              checked={o.https}
              onChange={(e) => set({ https: e.target.checked })}
              label="The site is served over HTTPS"
            />
            {error && (
              <p role="alert" className="text-sm" style={{ color: "var(--danger)" }}>
                {error}
              </p>
            )}
          </div>
        </Card>
        {files.map((f) => (
          <FileCard key={f.path} file={f} />
        ))}
        <Callout tone="info">
          <strong>The bot is not scaled.</strong> Discord allows one connection per bot, so the bot
          always runs as one instance. The API and dashboard can run as many replicas as you set.{" "}
          <a href={DOCS}>Scaling guide</a>
        </Callout>
      </div>
    </Page>
  );
}
