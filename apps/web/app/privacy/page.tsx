import type { Metadata } from "next";

import { OwnerFrame } from "@/components/owner/frame";
import { Screen } from "@/components/owner/screen";
import { appEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Privacy | OwnerPilot" };
// The contact address comes from the server's settings.
export const dynamic = "force-dynamic";

const parts: { title: string; lines: string[] }[] = [
  {
    title: "What we keep",
    lines: [
      "Your name, email address and a scrambled form of your password that cannot be read back.",
      "What you type in: your business details, jobs, products, costs, hours, miles, quotes, invoices, the payments you mark and what you put aside for tax.",
      "Your customers’ names, emails, phone numbers and your notes about them, if you add them.",
      "Receipts and photos of your work, if you add them. We make them smaller and remove what is hidden in the file, such as where it was taken.",
      "The internet address and browser of each sign-in, to keep your account safe.",
    ],
  },
  {
    title: "What we never ask for",
    lines: [
      "Your bank account or your customers’ cards. OwnerPilot does not take or move their money.",
      "Your card number. If you buy a paid plan, you pay on a page of Stripe, our payment company. We only see that you paid and until when.",
      "Your location or your contacts. We only get the photos you pick or take in the app.",
    ],
  },
  {
    title: "What we use it for",
    lines: [
      "To show you your prices, quotes, invoices, payments and profit.",
      "To email you when you create your account or ask for a new password.",
      "To email a reminder to your customer, only for an invoice where you turned reminders on.",
    ],
  },
  {
    title: "Who sees it",
    lines: [
      "You, when you are signed in.",
      "Anyone with the link sees your page to share, if you turn it on: only what you typed for that page. Search engines are asked not to list it. You can turn it off at any time.",
      "If a customer writes you a review, you see their stars, their words and the name they typed. If you show it on your page, so does anyone with the link. The customer can change it or take it back with their own link.",
      "Customers see only the quotes, invoices, reminders and review links you send them. They never see your costs, hours, notes or photos.",
      "The companies that host our app, database and email store or carry it for us.",
      "We do not sell your data, show ads or use tracking cookies.",
    ],
  },
  {
    title: "When you use the AI helper",
    lines: [
      "Only when you tap Ask, your question goes to Anthropic, the company whose AI writes the answer. Your saved numbers go with it: jobs, products, amounts, dates, miles, your business name and your customers’ names.",
      "Never your customers’ emails or phone numbers, your notes or your photos.",
      "When you say a job out loud, your phone or browser turns your voice into words. Some send the sound to their maker, such as Google, to do that. We never get the sound. The words go to Anthropic when you tap “Fill in the price for me”.",
      "We do not keep your questions or what you said. We only count them. If you report an answer, we keep that question, the answer and your note, and read them to make the helper better.",
      "If you never use it, nothing is sent.",
    ],
  },
  {
    title: "How long we keep it",
    lines: [
      "Until you delete it. You can delete a job, product, customer or photo at any time.",
      "To delete everything, open More and tap “Delete my account”. It is gone from the app right away. Copies in our backups go away as those backups expire.",
    ],
  },
  {
    title: "Good to know",
    lines: [
      "We use cookies only to keep you signed in, and to know when you use the Android app.",
      "OwnerPilot is for people running a business. It is not for children under 13.",
      "If this page changes in a way that matters, we tell you in the app first.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <OwnerFrame trade="sell">
      <Screen
        back="/"
        label="OwnerPilot"
        text="Last changed December 29, 2026."
        title="Your data stays yours"
        trade="sell"
      >
        {parts.map(({ title, lines }) => (
          <section key={title} className="op-card flex flex-col gap-2">
            <h2 className="op-num text-xl">{title}</h2>
            <ul className="flex list-disc flex-col gap-2 pl-5">
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
        <section className="op-card flex flex-col gap-2">
          <h2 className="op-num text-xl">Questions</h2>
          {appEnv.supportEmail ? (
            <p>
              Write to{" "}
              <a className="op-link" href={`mailto:${appEnv.supportEmail}`}>
                {appEnv.supportEmail}
              </a>
              . You can also ask for a copy of your data there.
            </p>
          ) : (
            <p>A contact address is added here before OwnerPilot opens.</p>
          )}
        </section>
      </Screen>
    </OwnerFrame>
  );
}
