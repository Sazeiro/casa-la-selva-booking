"use client";

import { DirectBooking } from "@/components/direct-booking";

export function BookingStep({
  onAlreadyBooked,
}: {
  onAlreadyBooked: () => void;
}) {
  return <DirectBooking onAlreadyBooked={onAlreadyBooked} />;
}
