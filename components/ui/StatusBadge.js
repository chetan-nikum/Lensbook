import { statusLabel, paymentState } from "@/lib/format";

export function StatusBadge({ status }) {
  return <span className={`status s-${status}`}>{statusLabel(status)}</span>;
}

export function PaymentBadge({ booking }) {
  const st = paymentState(booking);
  return <span className={`status ${st.key}`}>{st.label}</span>;
}
