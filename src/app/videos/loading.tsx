export default function VideosLoading() {
  return (
    <main className="min-h-screen bg-slate-50 font-sans">
      {/* Breadcrumb strip skeleton */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-3">
          <div className="h-4 w-32 bg-slate-200 rounded-full animate-pulse" />
        </div>
      </div>

      <section className="py-6 sm:py-8 px-4 sm:px-6 md:px-10">
        <div className="max-w-7xl mx-auto">
          <div className="h-3.5 w-20 bg-slate-200 rounded-full mb-4 animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="w-full aspect-video bg-slate-200 rounded-xl animate-pulse"
              />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
