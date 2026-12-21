import { useParams } from "react-router-dom";
import { BackLink } from "../../components/BackLink";
import { TicketView } from "../../features/tickets/TicketView";
import styles from "./TicketPage.module.css";

/** /tickets/:ticketId — the full-page conversation. */
export default function TicketPage() {
  const { ticketId = "" } = useParams();
  return (
    <div className={styles.page}>
      <TicketView
        key={ticketId}
        ticketId={ticketId}
        backSlot={<BackLink to="/tickets" label="Back to tickets" />}
      />
    </div>
  );
}
