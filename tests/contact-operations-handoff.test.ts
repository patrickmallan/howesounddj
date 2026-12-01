import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  send: vi.fn(),
  forward: vi.fn(),
}));
vi.mock("next/server", () => ({
  NextResponse: { json: (body: unknown, init?: ResponseInit) => Response.json(body, init) },
}));
vi.mock("resend", () => ({ Resend: class { emails = { send: mocks.send }; } }));
vi.mock("@/lib/api-rate-limit", () => ({
  RATE_LIMIT_IDS: { contact: "contact" },
  checkApiRateLimit: async () => "allowed",
}));
vi.mock("@/lib/turnstile", () => ({ verifyTurnstileToken: async () => true }));
vi.mock("@/lib/is-isolated-preview", () => ({ isIsolatedPreview: () => false }));
vi.mock("@/lib/website-inquiry-server", () => ({ forwardWebsiteInquiry: mocks.forward }));

import { POST } from "@/app/api/contact/route";

const journeyId = "11111111-1111-4111-8111-111111111111";
const input = {
  formType: "availability_inquiry",
  name: "Test Couple",
  partnerName: "",
  email: "test@example.invalid",
  phone: "",
  weddingDate: "2027-06-12",
  venue: "Squamish",
  guestCount: "100",
  servicesNeeded: "DJ",
  message: "A wedding enquiry",
  turnstileToken: "fixture-token",
  journeyId,
};

describe("accepted website enquiry to Operations", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("links the accepted operator email receipt to the anonymous journey", async () => {
    vi.stubEnv("RESEND_API_KEY", "fixture-key");
    vi.stubEnv("CONTACT_TO_EMAIL", "patrick@example.invalid");
    vi.stubEnv("CONTACT_FROM_EMAIL", "hello@example.invalid");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "fixture-secret");
    vi.spyOn(console, "log").mockImplementation(() => {});
    mocks.send.mockReset().mockResolvedValue({ data: { id: "email-fixture" }, error: null });
    mocks.forward.mockReset().mockResolvedValue(true);
    const response = await POST(new Request("https://www.example.invalid/api/contact", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
    }));
    expect(response.status).toBe(200);
    expect(mocks.forward).toHaveBeenCalledWith(expect.objectContaining({
      journeyId, resendEmailId: "email-fixture", email: input.email,
    }));
    expect(mocks.send.mock.calls[0][0].text).toContain(`Availability journey: ${journeyId}`);
  });

  it("does not create a lead when email sending fails", async () => {
    vi.stubEnv("RESEND_API_KEY", "fixture-key");
    vi.stubEnv("CONTACT_TO_EMAIL", "patrick@example.invalid");
    vi.stubEnv("CONTACT_FROM_EMAIL", "hello@example.invalid");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "fixture-secret");
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.send.mockReset().mockResolvedValue({ data: null, error: { name: "test", statusCode: 500, message: "failed" } });
    mocks.forward.mockReset();
    const response = await POST(new Request("https://www.example.invalid/api/contact", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
    }));
    expect(response.status).toBe(502);
    expect(mocks.forward).not.toHaveBeenCalled();
  });

  it("keeps the accepted email successful when Operations is unavailable", async () => {
    vi.stubEnv("RESEND_API_KEY", "fixture-key");
    vi.stubEnv("CONTACT_TO_EMAIL", "patrick@example.invalid");
    vi.stubEnv("CONTACT_FROM_EMAIL", "hello@example.invalid");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "fixture-secret");
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mocks.send.mockReset().mockResolvedValue({ data: { id: "email-fixture" }, error: null });
    mocks.forward.mockReset().mockRejectedValue(new Error("Operations unavailable"));
    const response = await POST(new Request("https://www.example.invalid/api/contact", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
    }));
    expect(response.status).toBe(200);
    expect(mocks.send).toHaveBeenCalledTimes(2);
  });
});
