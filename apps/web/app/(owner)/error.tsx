"use client";

export default function OwnerError({ retry }: { retry: () => void }) {
  return (
    <main className="flex flex-1 flex-col justify-center gap-4 px-4 py-10">
      <div className="op-card flex flex-col gap-3" role="alert">
        <h1 className="op-title">We could not load this screen</h1>
        <p>
          Everything you saved is still there. Check your connection, then try
          again.
        </p>
        <button className="op-button" onClick={() => retry()} type="button">
          Try again
        </button>
      </div>
    </main>
  );
}
