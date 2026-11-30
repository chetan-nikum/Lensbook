"use client";
import { useCallback, useEffect, useState } from "react";
import { SEED_BOOKINGS } from "./data";

const KEY = "lensbook.bookings.v1";

export const paidOf = (b) => b.payments.reduce((s, p) => s + p.amount, 0);

export function statusOf(b) {
  const paid = paidOf(b);
  if (paid <= 0) return { key: "awaiting", label: "Awaiting advance" };
  if (paid >= b.total) return { key: "paid", label: "Fully paid" };
  return { key: "partial", label: "Advance paid" };
}

export function useBookings() {
  const [bookings, setBookings] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      setBookings(raw ? JSON.parse(raw) : SEED_BOOKINGS);
    } catch {
      setBookings(SEED_BOOKINGS);
    }
    setReady(true);
  }, []);

  const update = useCallback((fn) => {
    setBookings((prev) => {
      const next = fn(prev);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const addBooking = useCallback((b) => update((prev) => [b, ...prev]), [update]);

  const addPayment = useCallback(
    (id, payment) =>
      update((prev) => prev.map((b) => (b.id === id ? { ...b, payments: [...b.payments, payment] } : b))),
    [update]
  );

  const removeBooking = useCallback((id) => update((prev) => prev.filter((b) => b.id !== id)), [update]);

  const reset = useCallback(() => update(() => SEED_BOOKINGS), [update]);

  return { bookings, ready, addBooking, addPayment, removeBooking, reset };
}
