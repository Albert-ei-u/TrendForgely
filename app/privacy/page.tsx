import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Privacy Policy", description: "How TrendForgely handles your data." };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="We collect as little as possible. This page explains what we handle, why, and who helps us run the service."
      sections={[
        {
          id: "what",
          title: "What we collect",
          body: (
            <ul>
              <li><b>Topics, instructions and generated content</b> you create in the Studio.</li>
              <li><b>Your region preference</b>, so we can show local trends.</li>
              <li><b>Payment details</b> are entered on Stripe&apos;s secure page — we never see or store your card number.</li>
              <li><b>Your email</b>, only if you subscribe to the trend digest or create an account.</li>
              <li><b>Basic technical data</b> such as IP address, used to prevent abuse (for example, rate limits).</li>
            </ul>
          ),
        },
        {
          id: "storage",
          title: "Where your projects are stored",
          body: (
            <p>
              Right now your projects are saved <b>in your own browser</b> on your device. Clearing your browser data
              deletes them. When accounts launch, projects will be stored in our database so they sync across devices.
            </p>
          ),
        },
        {
          id: "partners",
          title: "Services that help us",
          body: (
            <>
              <p>To generate content and show trends, your topic and instructions are sent to:</p>
              <ul>
                <li><b>AI providers</b> (such as Groq and Hugging Face) to write text and create images.</li>
                <li><b>Trend sources</b> (Google Trends, Google News, YouTube) — we only read public data from them.</li>
                <li><b>Stripe</b> to process payments.</li>
              </ul>
              <p>Each provider handles data under its own privacy policy. We don&apos;t sell your data.</p>
            </>
          ),
        },
        {
          id: "cookies",
          title: "Cookies & local storage",
          body: <p>We use your browser&apos;s storage for essentials only: your saved projects, region and view preferences. No advertising trackers.</p>,
        },
        {
          id: "rights",
          title: "Your choices",
          body: (
            <ul>
              <li>Delete any project from your Library at any time.</li>
              <li>Unsubscribe from emails with one click.</li>
              <li>Ask us to access or delete any data we hold about you.</li>
            </ul>
          ),
        },
        {
          id: "changes",
          title: "Changes to this policy",
          body: <p>If we make meaningful changes, we&apos;ll update the date at the top of this page and, where appropriate, notify you.</p>,
        },
      ]}
    />
  );
}
