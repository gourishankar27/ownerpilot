import Link from "next/link";

export default function OwnerNotFound() {
  return (
    <main className="flex flex-1 flex-col justify-center gap-4 px-4 py-10">
      <div className="op-card flex flex-col gap-3">
        <h1 className="op-title">We could not find that</h1>
        <p>It may have been deleted.</p>
        <Link className="op-button" href="/home">
          Go to home
        </Link>
      </div>
    </main>
  );
}
