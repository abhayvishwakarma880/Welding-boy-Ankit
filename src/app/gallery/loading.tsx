export default function GalleryLoading() {
  return (
    <main className="min-h-screen bg-slate-50 font-sans">
      {/* Breadcrumb strip skeleton */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-3">
          <div className="h-4 w-32 bg-slate-200 rounded-full animate-pulse" />
        </div>
      </div>

      <section className="py-6 sm:py-8 px-4 sm:px-6 md:px-10">
        <div className="max-w-7xl mx-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="aspect-square bg-slate-200 rounded-xl animate-pulse"
            />
          ))}
        </div>
      </section>
    </main>
  );
}
