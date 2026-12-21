import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { Avatar, Button, Card, Field, Input } from "@openmodmail/ui";
import { DISCORD_LOGIN_URL, updateProfile } from "../../api/auth";
import { useAuth } from "../../auth/context";
import { Callout } from "../../components/Callout";
import { Page, PageHeader } from "../../components/PageHeader";
import { useApiMutation } from "../../lib/useApiMutation";
import styles from "../../components/shared.module.css";

export default function ProfilePage() {
  const { user, setMe, workspace, role } = useAuth();
  const [params] = useSearchParams();
  const [name, setName] = useState(user?.displayName ?? "");
  const save = useApiMutation((n: string) => updateProfile(n), {
    success: "Profile updated",
    onSuccess: (me) => setMe(me),
  });
  if (!user) return null;
  const trimmed = name.trim();
  const invalid = trimmed.length === 0 || trimmed.length > 60;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!invalid && trimmed !== user.displayName) save.mutate(trimmed);
  };

  return (
    <Page>
      <PageHeader title="Profile" description="How you appear to your team." />
      <div className={styles.sections}>
        {params.get("discord") === "linked" && (
          <Callout tone="ok" icon={<CheckCircle2 size={16} />}>
            Discord account linked.
          </Callout>
        )}
        <Card>
          <form className={styles.form} onSubmit={submit} noValidate>
            <div className={styles.person}>
              <Avatar name={user.displayName} src={user.avatarUrl ?? undefined} size="lg" />
              <div>
                <span className={styles.personName}>{user.displayName}</span>
                <span className={styles.sub}>
                  {role?.name ?? "No role"} · {workspace?.name ?? "No workspace"}
                </span>
              </div>
            </div>
            <Field
              label="Display name"
              required
              error={invalid ? "Enter a name up to 60 characters." : null}
            >
              <Input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Email" hint="Your sign-in address. Ask an administrator to change it.">
              <Input value={user.email ?? "Not set (signed in with Discord)"} readOnly />
            </Field>
            <div className={styles.formActions}>
              <Button
                type="submit"
                variant="primary"
                loading={save.isPending}
                disabled={invalid || trimmed === user.displayName}
              >
                Save changes
              </Button>
            </div>
          </form>
        </Card>
        <Card>
          <h2 className="text-md" style={{ margin: "0 0 var(--space-2)" }}>
            Discord
          </h2>
          <p
            className="text-sm"
            style={{ margin: "0 0 var(--space-3)", color: "var(--text-secondary)" }}
          >
            {user.discordLinked
              ? "Your Discord account is linked. It is used for sign-in and for Discord notifications."
              : "Link your Discord account to sign in with it and get Discord notifications."}
          </p>
          {!user.discordLinked && (
            <Button variant="secondary" onClick={() => window.location.assign(DISCORD_LOGIN_URL)}>
              Connect Discord
            </Button>
          )}
        </Card>
      </div>
    </Page>
  );
}
