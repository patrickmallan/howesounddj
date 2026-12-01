import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { forwardWebsiteInquiry } from "@/lib/website-inquiry-server";

const inquiry = {
  journeyId: "11111111-1111-4111-8111-111111111111",
  resendEmailId: "email-fixture",
  name: "Test Couple",
  partnerName: "",
  email: "test@example.invalid",
  phone: "",
  weddingDate: "2027-06-12",
  venue: "Squamish",
  guestCount: "100",
  servicesNeeded: "DJ",
  message: "A wedding enquiry",
  receivedAt: "2026-11-30T20:00:00Z",
};

describe("Operations website enquiry forwarding", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it("retries an outage with the same email receipt", async () => {
    vi.stubEnv("HSDJ_OPERATIONS_WEBSITE_INQUIRY_API_URL", "https://ops.example.invalid/api/public/website-inquiries");
    vi.stubEnv("WEBSITE_INQUIRY_INGEST_SECRET", "fixture-secret");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({ ok: true, status: 200 });
    vi.stubGlobal("fetch", fetchMock);
    expect(await forwardWebsiteInquiry(inquiry)).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][1].body).toBe(fetchMock.mock.calls[1][1].body);
  });
  it("never logs client identity on failure", async () => {
    vi.stubEnv("HSDJ_OPERATIONS_WEBSITE_INQUIRY_API_URL", "https://ops.example.invalid/api/public/website-inquiries");
    vi.stubEnv("WEBSITE_INQUIRY_INGEST_SECRET", "fixture-secret");
    const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 401 }));
    expect(await forwardWebsiteInquiry(inquiry)).toBe(false);
    expect(JSON.stringify(warning.mock.calls)).not.toContain(inquiry.email);
  });
});
