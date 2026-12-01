import "server-only";

type WebsiteInquiry = {
  journeyId: string;
  resendEmailId: string;
  name: string;
  partnerName: string;
  email: string;
  phone: string;
  weddingDate: string;
  venue: string;
  guestCount: string;
  servicesNeeded: string;
  message: string;
  receivedAt: string;
};

function endpoint(): string | null {
  const explicit = process.env.HSDJ_OPERATIONS_WEBSITE_INQUIRY_API_URL?.trim();
  const base = process.env.HSDJ_OPERATIONS_API_BASE_URL?.trim();
  return explicit?.replace(/\/$/, "") ??
    (base ? `${base.replace(/\/$/, "")}/api/public/website-inquiries` : null);
}

export async function forwardWebsiteInquiry(inquiry: WebsiteInquiry): Promise<boolean> {
  const url = endpoint();
  const secret = process.env.WEBSITE_INQUIRY_INGEST_SECRET?.trim();
  if (!url || !secret) {
    console.warn("[website-inquiry] forward_unconfigured");
    return false;
  }
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify(inquiry),
        cache: "no-store",
        signal: AbortSignal.timeout(1_800),
      });
      if (response.ok) return true;
      if (response.status !== 429 && response.status < 500) break;
    } catch { /* retry transient failure */ }
  }
  // The operator email already contains the opaque journey ID for reconciliation.
  console.warn("[website-inquiry] forward_failed");
  return false;
}
