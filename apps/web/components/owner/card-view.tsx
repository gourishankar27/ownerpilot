import { Mail, MapPin, MessageSquareText, Phone } from "lucide-react";

import type { CardInput, ShownReview } from "@ownerpilot/contracts";

import { Stars } from "@/components/owner/stars";
import { servicePrice } from "@/lib/owner/card";
import { monthYear } from "@/lib/owner/dates";

/** Everything below the header of a shared page. Its owner sees the same as a preview. */
export function CardView({
  card,
  reviews,
}: {
  card: CardInput;
  reviews: ShownReview[];
}) {
  const number = card.phone.replace(/[^\d+]/g, "");
  return (
    <>
      {card.area || card.about ? (
        <section aria-label="About" className="op-card flex flex-col gap-2">
          {card.area ? (
            <p className="flex items-center gap-2 font-bold">
              <MapPin aria-hidden="true" className="flex-none" size={20} />
              <span className="min-w-0 break-words">{card.area}</span>
            </p>
          ) : null}
          {card.about ? (
            <p className="break-words whitespace-pre-line">{card.about}</p>
          ) : null}
        </section>
      ) : null}
      {card.services.length ? (
        <section aria-label="Prices" className="op-card">
          <h2 className="op-num text-xl">Prices</h2>
          <ul>
            {card.services.map((service, index) => (
              <li
                key={index}
                className="op-row op-line min-h-[54px] py-2 last:border-0"
              >
                <span className="min-w-0 break-words">{service.title}</span>
                <span className="op-num flex-none text-lg">
                  {servicePrice(service)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {reviews.length ? (
        <section aria-label="Reviews" className="op-card">
          <h2 className="op-num text-xl">Reviews</h2>
          <ul>
            {reviews.map((review, index) => (
              <li key={index} className="op-line flex flex-col gap-1 py-3">
                <Stars stars={review.stars} />
                {review.words ? (
                  <p className="break-words whitespace-pre-line">
                    {review.words}
                  </p>
                ) : null}
                <p className="op-quiet text-[15px] break-words">
                  {review.name}, {monthYear(review.writtenOn)}
                </p>
              </li>
            ))}
          </ul>
          <p className="op-quiet pt-3 text-[15px]">
            Each one was written through a private link for a finished job.{" "}
            {card.name} chose which ones to show.
          </p>
        </section>
      ) : null}
      {card.phone || card.email ? (
        <section
          aria-label="Get in touch"
          className="op-card flex flex-col gap-3"
        >
          <h2 className="op-num text-xl">Get in touch</h2>
          {number ? (
            <div className="grid grid-cols-2 gap-2.5">
              <a className="op-button" href={`tel:${number}`}>
                <span className="flex items-center gap-2">
                  <Phone aria-hidden="true" size={20} /> Call
                </span>
              </a>
              <a className="op-button" href={`sms:${number}`}>
                <span className="flex items-center gap-2">
                  <MessageSquareText aria-hidden="true" size={20} /> Text
                </span>
              </a>
            </div>
          ) : null}
          {card.phone ? (
            <p className="text-center break-words">{card.phone}</p>
          ) : null}
          {card.email ? (
            <a
              className="op-link min-w-0 gap-2 self-center"
              href={`mailto:${encodeURIComponent(card.email)}`}
            >
              <Mail aria-hidden="true" className="flex-none" size={18} />
              <span className="min-w-0 break-all">{card.email}</span>
            </a>
          ) : null}
        </section>
      ) : null}
    </>
  );
}
