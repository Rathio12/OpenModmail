import { ComingSoon } from "../../components/ComingSoon";
import { Page, PageHeader } from "../../components/PageHeader";

/** PLACEHOLDER: replace with the real page. */
export default function CustomersPage() {
  return (
    <Page>
      <PageHeader title="Customers" description="People who have contacted your server." />
      <ComingSoon what="Customers" />
    </Page>
  );
}
