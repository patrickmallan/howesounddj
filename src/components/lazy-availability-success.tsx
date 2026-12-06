"use client";

import dynamic from "next/dynamic";
import { AvailabilityCheckingState } from "@/components/availability-checking-state";

// The success UI begins loading while the visitor enters a date, without
// competing with the opening artwork on a first visit.
export function warmAvailabilitySuccess() {
  void import("@/components/post-availability-success").catch(() => undefined);
}

export const PostAvailabilitySuccess = dynamic(
  () => import("@/components/post-availability-success").then((module) => module.PostAvailabilitySuccess),
  { loading: () => <AvailabilityCheckingState /> },
);
