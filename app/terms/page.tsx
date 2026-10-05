import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Terms of Service", description: "The rules for using TrendForgely." };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro="By using TrendForgely you agree to these terms. We've kept them short and readable."
      sections={[
        {
          id: "service",
          title: "The service",
          body: (
            <p>
              TrendForgely shows trending topics and uses AI to help you create content — text, images and short videos.
              Generating and previewing is free; downloading clean, watermark-free files requires a paid plan.
            </p>
          ),
        },
        {
          id: "content",
          title: "Your content",
          body: (
            <ul>
              <li>Once you pay for an export, you may use the files for personal and commercial purposes.</li>
              <li><b>Review AI output before publishing.</b> AI can make mistakes, and you&apos;re responsible for what you post.</li>
              <li>Check that your posts follow each platform&apos;s rules and respect other people&apos;s rights.</li>
            </ul>
          ),
        },
        {
          id: "fair-use",
          title: "Fair use",
          body: (
            <ul>
              <li>Don&apos;t use TrendForgely to create content that is illegal, hateful, harassing or misleading.</li>
              <li>Don&apos;t try to overload, scrape or bypass limits on the service.</li>
              <li>Free usage has limits so the service stays available for everyone.</li>
            </ul>
          ),
        },
        {
          id: "payments",
          title: "Payments & refunds",
          body: (
            <p>
              Payments are processed by Stripe. One-time purchases unlock the exports described at checkout; subscriptions
              renew monthly until cancelled. If something went wrong with an export, contact us and we&apos;ll make it right.
            </p>
          ),
        },
        {
          id: "trends",
          title: "Trend data",
          body: (
            <p>
              Trends come from public sources such as Google Trends, Google News and YouTube. We don&apos;t guarantee that a
              topic will perform well — the viral score is an estimate, not a promise.
            </p>
          ),
        },
        {
          id: "changes",
          title: "Changes & ending",
          body: <p>We may update these terms or the service. You can stop using TrendForgely at any time.</p>,
        },
      ]}
    />
  );
}
