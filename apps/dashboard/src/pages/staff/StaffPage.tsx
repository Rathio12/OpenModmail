import { ComingSoon } from "../../components/ComingSoon";
import { Page, PageHeader } from "../../components/PageHeader";

/** PLACEHOLDER: replace with the real page. */
export default function StaffPage() {
  return (
    <Page>
      <PageHeader title="Staff" description="Manage the people who answer tickets." />
      <ComingSoon what="Staff" />
    </Page>
  );
}
