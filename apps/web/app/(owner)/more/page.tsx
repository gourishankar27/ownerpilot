import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";

import type { Helper } from "@ownerpilot/contracts";

import { OwnerNav } from "@/components/owner/nav";
import { Screen } from "@/components/owner/screen";
import { SignOut } from "@/components/owner/sign-out";
import { appEnv } from "@/lib/env";
import { loadWork, requireProfile } from "@/lib/owner/server";
import { requireUser } from "@/lib/session";

const helperQuestions = [
  [
    "How does the helper answer me?",
    "Open Ask and type a question about your own work. An AI reads your saved numbers and writes a short answer. If your numbers do not hold the answer, it says so. You have a set number of questions each month. The quick answers never use them up. AI can be wrong, so check anything important.",
  ],
  [
    "Can I say a job instead of typing it?",
    "Yes. Tap “Price a new job”, then “Say it instead of typing”. Say what the job is, who it is for, what you will spend and how long it takes. The price is filled in for you to check. Nothing is saved or sent until you say so. Each spoken job counts as one question.",
  ],
];

const questions = [
  [
    "What does OwnerPilot do?",
    "It helps you know what to charge, and what you really made after every cost. It keeps track of money. It never takes or moves it.",
  ],
  [
    "How is my price worked out?",
    "Your costs, your time at your hourly goal, and a 10% cushion for surprises. If you sell online, the marketplace fee is covered too. Tap “Why this price?” to see each part.",
  ],
  [
    "What if I do not know a cost yet?",
    "Put in your best guess. You can change it any time.",
  ],
  [
    "Should I take a job at their price?",
    "Open Jobs and tap “Should I take this job?”. Put in the offer, your costs and your time. You see what an hour would earn, and what to ask for if it is too low.",
  ],
  [
    "Can customers see my costs?",
    "No. A quote or invoice shows what is included and the price. Your costs, hours and hourly goal are only for you.",
  ],
  [
    "How do I see what I really made?",
    "When a job is done, open it and tap “Finish this job”. If you sell products, tap “Add a sale”. Put in what you really spent and your time. You see what is left, and what each hour earned, before taxes.",
  ],
  [
    "Where are my customers?",
    "Open Jobs and tap “Customers”. Anyone you name on a job is added for you. Keep notes there for next time. Only you see them.",
  ],
  [
    "Can I add jobs from before OwnerPilot?",
    "Yes. Open Jobs and tap “Add a job you did before”. The name, the day, the price and your best guess of the costs and hours are enough. The more you add, the sooner the app can spot patterns.",
  ],
  [
    "How do I get people to book again?",
    "Open Jobs, “Customers”, then “Who could book again?”. It lists people who booked around this time last year, or who have been quiet for a while, with a message to change and send. Nothing is ever sent for you.",
  ],
  [
    "How do I repeat a job?",
    "Open the job and tap “Do this job again”. For work you do often, tap “Save as a ready-made job”. It then waits under Jobs, with the costs, hours, quote and checklist filled in.",
  ],
  [
    "What are the photos for?",
    "Open a job and tap “Add photos”. Snap a receipt and type the amount, and it is filled in when you finish the job. Before-and-after photos show your work if anyone asks. Only you can open them.",
  ],
  [
    "Why keep track of miles?",
    "In the US, driving for work can lower what you pay tax on. Write down each drive with the day, the miles and why. OwnerPilot adds them up for the year at the IRS rate.",
  ],
  [
    "How do I see how my week or month went?",
    "Open Home and tap “Your week”, or “How your week went” below. You see what you made, what each hour earned, what you spent and what came in. Tap Month or Year for more, and the arrows to look back. The year has a PDF for your tax pro.",
  ],
  [
    "Which months are busy or slow for me?",
    "Open “Your months ahead” below. After 3 months the app warns you when a month looks slow. After a year it shows your busy and slow months before they come. Add jobs you did before to get there sooner.",
  ],
  [
    "Can I show people what I did this year?",
    "Yes. Open your year, then “Your year as a picture to share”. It is ready from December. It shows counts such as jobs and customers, and names nobody. What you made is left off unless you turn it on.",
  ],
  [
    "How much should I keep for tax?",
    "Nobody takes tax out of what customers pay you, so a bill comes later. Open “Money to keep for tax” below. It suggests a share of what you made and keeps count of what you put aside. It is a suggestion, not tax advice.",
  ],
  [
    "Can I send people my prices?",
    "Yes. Open “Your page to share” below. Say what you do, what it costs and how to reach you. Nobody can see it until you turn it on, and you can turn it off again.",
  ],
  [
    "How do I get reviews?",
    "Open a finished job and tap “Ask for a review”. Your customer gets their own link and writes it there. You pick which reviews show on your page. You cannot change what they wrote.",
  ],
  [
    "Does OwnerPilot take payments?",
    "No. Your customer pays you the way you agree on. You tap “They paid” here, so you always know who still owes you.",
  ],
  [
    "Who can see my numbers?",
    "Only you, when you are signed in with your own account. The page you share has only what you typed for it.",
  ],
];

export default async function MorePage() {
  const [user, profile] = await Promise.all([requireUser(), requireProfile()]);
  const helper = await loadWork<Helper>("/helper");
  return (
    <Screen
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      text="Short answers in plain words."
      title="How it works"
      trade={profile.trade}
    >
      <div className="op-card py-1">
        {[...questions, ...(helper?.on ? helperQuestions : [])].map(
          ([question, answer]) => (
            <details key={question} className="op-line group last:border-0">
              <summary className="op-row min-h-[62px] cursor-pointer list-none font-bold">
                {question}
                <span className="grid size-8 flex-none place-items-center rounded-full bg-[var(--op-tint)] group-open:rotate-45 group-open:bg-[var(--op-accent)]">
                  <Plus aria-hidden="true" size={18} strokeWidth={3} />
                </span>
              </summary>
              <p className="pb-4">{answer}</p>
            </details>
          ),
        )}
      </div>
      <div className="op-card py-1">
        <Link className="op-row op-line min-h-[58px] font-bold" href="/start">
          Your work, hourly goal and name
          <ChevronRight aria-hidden="true" size={20} />
        </Link>
        <Link className="op-row op-line min-h-[58px] font-bold" href="/miles">
          Miles you drove
          <ChevronRight aria-hidden="true" size={20} />
        </Link>
        <Link className="op-row op-line min-h-[58px] font-bold" href="/card">
          Your page to share
          <ChevronRight aria-hidden="true" size={20} />
        </Link>
        <Link
          className="op-row op-line min-h-[58px] font-bold"
          href="/summary/week"
        >
          How your week went
          <ChevronRight aria-hidden="true" size={20} />
        </Link>
        <Link className="op-row op-line min-h-[58px] font-bold" href="/months">
          Your months ahead
          <ChevronRight aria-hidden="true" size={20} />
        </Link>
        <Link className="op-row op-line min-h-[58px] font-bold" href="/tax">
          Money to keep for tax
          <ChevronRight aria-hidden="true" size={20} />
        </Link>
        {profile.hasPlans ? (
          <Link className="op-row op-line min-h-[58px] font-bold" href="/plan">
            Your plan
            <ChevronRight aria-hidden="true" size={20} />
          </Link>
        ) : null}
        {appEnv.showOlderTools ? (
          <Link
            className="op-row op-line min-h-[58px] font-bold"
            href="/dashboard"
          >
            Older shop tools (best on a computer)
            <ChevronRight aria-hidden="true" size={20} />
          </Link>
        ) : null}
        <Link className="op-row min-h-[58px] font-bold" href="/privacy">
          Your data and privacy
          <ChevronRight aria-hidden="true" size={20} />
        </Link>
      </div>
      <div className="op-card flex flex-col gap-3">
        <p>
          Signed in as <b className="break-all">{user.email}</b>
        </p>
        <SignOut />
        <Link className="op-link self-center" href="/account/delete">
          Delete my account
        </Link>
      </div>
    </Screen>
  );
}
