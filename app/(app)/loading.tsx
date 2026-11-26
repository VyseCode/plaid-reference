export default function Loading() {
  return (
    <div className="animate-pulse" aria-label="Loading">
      <div className="mb-7 space-y-3">
        <div className="h-3 w-28 rounded bg-[#e2e8e1]" />
        <div className="h-8 w-56 rounded bg-[#e2e8e1]" />
        <div className="h-4 w-96 max-w-full rounded bg-[#edf1ec]" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="card h-24 p-5">
            <div className="h-3 w-20 rounded bg-[#edf1ec]" />
            <div className="mt-4 h-6 w-28 rounded bg-[#e2e8e1]" />
          </div>
        ))}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="card h-72" />
        <div className="card h-72" />
      </div>
    </div>
  );
}
