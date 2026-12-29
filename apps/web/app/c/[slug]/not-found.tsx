import { OwnerFrame } from "@/components/owner/frame";

export default function CardNotFound() {
  return (
    <OwnerFrame trade="other">
      <main className="flex flex-1 flex-col justify-center px-4 py-10">
        <div className="op-card flex flex-col gap-3">
          <h1 className="op-title">This page is not shared</h1>
          <p>
            Check the link, or ask the person who sent it. They may have turned
            the page off.
          </p>
        </div>
      </main>
    </OwnerFrame>
  );
}
