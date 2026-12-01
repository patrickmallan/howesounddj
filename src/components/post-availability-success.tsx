"use client";

import { useEffect, useLayoutEffect, useRef, type MouseEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  POST_AVAILABILITY_COMPACT_CTA_LABEL,
  POST_AVAILABILITY_COMPACT_HEADLINE_CONFIRMATION,
  POST_AVAILABILITY_COMPACT_HEADLINE_LEAD,
  POST_AVAILABILITY_CTA_SUPPORT,
  POST_AVAILABILITY_EDIT_DATE_LABEL,
  POST_AVAILABILITY_FULL_PLANNING_SESSION,
  POST_AVAILABILITY_FULL_CTA_SUPPORT,
  POST_AVAILABILITY_INQUIRY_FALLBACK_LABEL,
  POST_AVAILABILITY_PRIMARY_CTA_LABEL,
  POST_AVAILABILITY_SR_STATUS,
  POST_AVAILABILITY_SUCCESS_HEADLINE_CONFIRMATION,
  POST_AVAILABILITY_SUCCESS_HEADLINE_LEAD,
  postAvailabilityConfirmedDateLabel,
} from "@/config/post-availability-copy";
import {
  formatMarriedAtVenue,
  getAvailabilitySuccessProofQuote,
  getReviewById,
  POST_AVAILABILITY_PROOF_COMPACT_ID,
  POST_AVAILABILITY_PROOF_FULL_ID,
} from "@/config/reviews";
import { ControllerButtonFace } from "@/components/controller-button-face";
import {
  roleActionFooter,
  roleAttributionName,
  roleAttributionVenue,
  roleConfirmationBar,
  roleConfirmationDate,
  roleConfirmationEdit,
  roleContentGroups,
  roleCtaSupport,
  roleHeadline,
  roleHeadlineLine,
  roleProofGroup,
  roleSupportingNarrative,
  roleTestimonial,
  formatAvailabilityTestimonialQuotation,
} from "@/components/post-availability-success-styles";
import { formatWeddingDateLong } from "@/lib/format-wedding-date";
import {
  PATRICKS_PICKS_DESCRIPTION,
  PATRICKS_PICKS_TITLE,
  PATRICKS_PICKS_URL,
} from "@/config/patricks-picks";
import { ANALYTICS_EVENTS, consultClickEventParams, trackEvent } from "@/lib/analytics";
import { buildPostAvailabilityCalendlyUrl } from "@/lib/post-availability-calendly";
import { postAvailabilityAnalyticsBase } from "@/lib/post-availability-analytics";
import { recordAvailabilityJourneyEvent } from "@/lib/availability-journey-client";
import { getPostAvailabilityContext } from "@/lib/post-availability-context";
import { isJourneyPagePath } from "@/lib/availability-journey-event";

export type PostAvailabilitySuccessVariant = "full" | "compact";

type Props = {
  variant: PostAvailabilitySuccessVariant;
  weddingDate: string;
  surface: string;
  /** Governed API factual message for assistive technology. */
  canonicalStatusMessage: string;
  onInquiryFallback?: () => void;
  onEditDate?: () => void;
  className?: string;
};

function isElementInitiallyVisible(element: HTMLElement): boolean {
  const rect = element.getBoundingClientRect();
  const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
  const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    rect.top >= 0 &&
    rect.left >= 0 &&
    rect.bottom <= viewportHeight &&
    rect.right <= viewportWidth
  );
}

const compactCtaClassName = [
  "hsdj-controller-button hsdj-controller-button--play",
  "w-full",
].join(" ");

const fullCtaClassName = [
  "hsdj-controller-button hsdj-controller-button--play",
  "w-full max-w-md",
].join(" ");

const supportingNarrative = roleSupportingNarrative();

export function PostAvailabilitySuccess({
  variant,
  weddingDate,
  surface,
  canonicalStatusMessage,
  onInquiryFallback,
  onEditDate,
  className = "",
}: Props) {
  const reduceMotion = useReducedMotion();
  const proofViewTracked = useRef(false);
  const ctaViewTracked = useRef(false);
  const successViewTracked = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const ctaRef = useRef<HTMLAnchorElement>(null);
  const proofRef = useRef<HTMLElement>(null);

  const formattedDate = formatWeddingDateLong(weddingDate);
  const proofId =
    variant === "full" ? POST_AVAILABILITY_PROOF_FULL_ID : POST_AVAILABILITY_PROOF_COMPACT_ID;
  const proof = getReviewById(proofId);
  const journeyId = getPostAvailabilityContext()?.journeyId;
  const calendlyUrl = buildPostAvailabilityCalendlyUrl({ surface, journeyId });
  const proofQuote = proof ? getAvailabilitySuccessProofQuote(proof) : "";

  useLayoutEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    if (successViewTracked.current) return;
    successViewTracked.current = true;
    const ctaVisible =
      variant === "compact" && ctaRef.current
        ? isElementInitiallyVisible(ctaRef.current)
        : undefined;
    trackEvent(
      ANALYTICS_EVENTS.postAvailabilitySuccessView,
      postAvailabilityAnalyticsBase(surface, weddingDate, variant, {
        ctaInitiallyVisible: ctaVisible,
      }),
    );
    if (journeyId) {
      recordAvailabilityJourneyEvent({ journeyId, eventType: "SUCCESS_VIEWED", pagePath: window.location.pathname, surface, experimentVariant: variant });
    }
  }, [journeyId, surface, weddingDate, variant]);

  useEffect(() => {
    const cta = ctaRef.current;
    if (!cta || ctaViewTracked.current) return;
    const recordView = () => {
      if (ctaViewTracked.current) return;
      ctaViewTracked.current = true;
      if (journeyId) recordAvailabilityJourneyEvent({ journeyId, eventType: "CONSULT_CTA_DISPLAYED", pagePath: window.location.pathname, surface, experimentVariant: variant });
    };
    if (typeof IntersectionObserver === "undefined") {
      if (isElementInitiallyVisible(cta)) recordView();
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && entry.intersectionRatio >= 0.5) {
        recordView();
        observer.disconnect();
      }
    }, { threshold: 0.5 });
    observer.observe(cta);
    return () => observer.disconnect();
  }, [journeyId, surface, variant]);

  useEffect(() => {
    const proofElement = proofRef.current;
    if (!proof || !proofElement || proofViewTracked.current) return;
    const recordView = () => {
      if (proofViewTracked.current) return;
      proofViewTracked.current = true;
      trackEvent(
        ANALYTICS_EVENTS.postAvailabilityProofView,
        postAvailabilityAnalyticsBase(surface, weddingDate, variant),
      );
      if (journeyId) recordAvailabilityJourneyEvent({ journeyId, eventType: "PROOF_VIEWED", pagePath: window.location.pathname, surface, experimentVariant: variant });
    };
    if (typeof IntersectionObserver === "undefined") {
      if (isElementInitiallyVisible(proofElement)) recordView();
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && entry.intersectionRatio >= 0.5) {
        recordView();
        observer.disconnect();
      }
    }, { threshold: 0.5 });
    observer.observe(proofElement);
    return () => observer.disconnect();
  }, [journeyId, proof, surface, weddingDate, variant]);

  function handleConsultClick(event: MouseEvent<HTMLAnchorElement>) {
    const pagePath = window.location.pathname;
    if (isJourneyPagePath(pagePath)) {
      event.currentTarget.href = buildPostAvailabilityCalendlyUrl({ surface, journeyId, pagePath });
    }
    trackEvent(
      ANALYTICS_EVENTS.bookConsultClick,
      consultClickEventParams({
        surface,
        intent: "post_availability_calendly",
        funnel_context: "post_availability",
      }),
    );
    trackEvent(
      ANALYTICS_EVENTS.calendlyClick,
      consultClickEventParams({
        surface,
        intent: "post_availability_calendly",
        funnel_context: "post_availability",
      }),
    );
  }

  function handleInquiryFallbackClick() {
    trackEvent(ANALYTICS_EVENTS.inquiryFallbackClick, {
      ...postAvailabilityAnalyticsBase(surface, weddingDate, variant),
      surface,
    });
    if (journeyId) recordAvailabilityJourneyEvent({ journeyId, eventType: "INQUIRY_FALLBACK_CLICKED", pagePath: window.location.pathname, surface });
    onInquiryFallback?.();
  }

  function handleEditDateClick() {
    trackEvent(
      ANALYTICS_EVENTS.changeDateClick,
      postAvailabilityAnalyticsBase(surface, weddingDate, variant),
    );
    if (journeyId) recordAvailabilityJourneyEvent({ journeyId, eventType: "DATE_CHANGED", pagePath: window.location.pathname, surface });
    onEditDate?.();
  }

  function handlePlaylistClick() {
    trackEvent(ANALYTICS_EVENTS.postAvailabilityPlaylistClick, {
      ...postAvailabilityAnalyticsBase(surface, weddingDate, variant),
      destination: "spotify",
      playlist: "patricks_picks",
    });
  }

  const motionProps = reduceMotion
    ? {}
    : {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] as const },
      };

  const ctaLabel =
    variant === "compact" ? POST_AVAILABILITY_COMPACT_CTA_LABEL : POST_AVAILABILITY_PRIMARY_CTA_LABEL;
  const ctaClassName = variant === "compact" ? compactCtaClassName : fullCtaClassName;
  const headlineLine = roleHeadlineLine();
  const headlineLead =
    variant === "compact"
      ? POST_AVAILABILITY_COMPACT_HEADLINE_LEAD
      : POST_AVAILABILITY_SUCCESS_HEADLINE_LEAD;
  const headlineConfirmation =
    variant === "compact"
      ? POST_AVAILABILITY_COMPACT_HEADLINE_CONFIRMATION
      : POST_AVAILABILITY_SUCCESS_HEADLINE_CONFIRMATION;
  const proofBlock = proof && proofQuote ? (
    <figure ref={proofRef} className={roleProofGroup()} data-availability-role="proof">
      <blockquote className={roleTestimonial()} data-availability-role="testimonial">
        {formatAvailabilityTestimonialQuotation(proofQuote)}
      </blockquote>
      <figcaption data-availability-role="attribution">
        <span className={roleAttributionName()}>{proof.attribution}</span>
        {proof.venue ? (
          <span className={roleAttributionVenue()}>
            {formatMarriedAtVenue(proof.venue)}
          </span>
        ) : null}
      </figcaption>
    </figure>
  ) : null;

  const bodyContent = (
    <>
      <div
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {POST_AVAILABILITY_SR_STATUS.available(formattedDate)} {canonicalStatusMessage}
      </div>

      <div
        className={
          variant === "compact"
            ? "flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain"
            : "flex flex-col"
        }
      >
        <div className={roleContentGroups(variant)}>
          {/* GROUP 1 : Confirmation */}
          <div className={roleConfirmationBar(variant)} data-availability-role="confirmation">
            <p className={`min-w-0 ${roleConfirmationDate()}`}>
              {postAvailabilityConfirmedDateLabel(formattedDate)}
            </p>
            {onEditDate ? (
              <button
                type="button"
                onClick={handleEditDateClick}
                className={roleConfirmationEdit()}
                aria-label={`Edit wedding date, currently ${formattedDate}`}
              >
                {POST_AVAILABILITY_EDIT_DATE_LABEL}
              </button>
            ) : null}
          </div>

          {/* GROUP 2 : Headline */}
          <h3
            ref={headingRef}
            id={`post-availability-success-heading-${variant}`}
            tabIndex={-1}
            className={roleHeadline(variant)}
            data-availability-role="headline"
          >
            <span className={headlineLine}>{headlineLead}</span>
            <span className={headlineLine}>{headlineConfirmation}</span>
          </h3>

          {variant === "full" ? (
            <p className={supportingNarrative} data-availability-role="supporting-narrative">
              {POST_AVAILABILITY_FULL_PLANNING_SESSION}
            </p>
          ) : null}

          {/* GROUP 3 : Proof */}
          {variant === "compact" ? proofBlock : null}
        </div>
      </div>

      {/* GROUP 4 : Action */}
      <footer className={roleActionFooter(variant)} aria-label="Next step" data-availability-role="action">
        <p className={roleCtaSupport()} data-availability-role="cta-support">
          {variant === "full" ? POST_AVAILABILITY_FULL_CTA_SUPPORT : POST_AVAILABILITY_CTA_SUPPORT}
        </p>
        <div className={variant === "compact" ? "mt-3 w-full" : "mt-4 w-full"}>
          <a
            ref={ctaRef}
            href={calendlyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={ctaClassName}
            data-availability-role="primary-cta"
            onClick={handleConsultClick}
          >
            <ControllerButtonFace eyebrow="Press play to" label={ctaLabel} control="play" />
          </a>
        </div>
        {variant === "full" && onInquiryFallback ? (
          <p className="mt-4 text-center text-sm text-white/60">
            <button
              type="button"
              onClick={handleInquiryFallbackClick}
              className="font-normal text-white/70 underline decoration-white/30 underline-offset-4 transition hover:text-white/90 hover:decoration-white/60"
            >
              {POST_AVAILABILITY_INQUIRY_FALLBACK_LABEL}
            </button>
          </p>
        ) : null}
        <div
          className="mx-auto mt-4 max-w-md border-t border-white/10 pt-3 text-center"
          data-availability-role="playlist"
        >
          <p className="text-sm font-semibold text-white/85">{PATRICKS_PICKS_TITLE}</p>
          <p className="mt-1 text-xs leading-relaxed text-white/60">
            {PATRICKS_PICKS_DESCRIPTION}
          </p>
          <a
            href={PATRICKS_PICKS_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handlePlaylistClick}
            className="mt-1 inline-flex min-h-11 items-center justify-center text-sm font-medium text-cyan-200 underline decoration-cyan-300/45 underline-offset-4 transition hover:text-cyan-100 hover:decoration-cyan-200 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            Listen on Spotify <span aria-hidden="true" className="ml-1">↗</span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </footer>
      {variant === "full" ? proofBlock : null}
    </>
  );

  if (variant === "compact") {
    return (
      <motion.div
        {...motionProps}
        className={`flex min-h-0 flex-1 flex-col ${className}`.trim()}
        role="region"
        aria-labelledby={`post-availability-success-heading-${variant}`}
      >
        {bodyContent}
      </motion.div>
    );
  }

  return (
    <motion.div
      {...motionProps}
      className={`flex flex-col rounded-[1.5rem] border border-amber-400/20 bg-amber-950/20 p-6 lg:p-8 ${className}`.trim()}
      role="region"
      aria-labelledby={`post-availability-success-heading-${variant}`}
    >
      {bodyContent}
    </motion.div>
  );
}
