export default function ProductDetailLoading() {
  return (
    <main className="min-h-screen bg-slate-50 py-10 px-4 font-sans">
      <div className="max-w-6xl mx-auto animate-pulse">
        <div className="h-4 w-32 bg-slate-200 rounded-full mb-6" />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">
          {/* Left: image & thumbs */}
          <div className="flex flex-col gap-3">
            <div className="w-full h-80 md:h-96 bg-slate-200 rounded-xl" />
            <div className="flex gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="w-16 h-16 bg-slate-200 rounded-lg shrink-0" />
              ))}
            </div>
          </div>

          {/* Right: details */}
          <div className="flex flex-col gap-4">
            <div className="h-5 w-24 bg-slate-200 rounded-full" />
            <div className="h-8 w-3/4 bg-slate-200 rounded-full" />
            <div className="h-20 w-full bg-slate-100 border border-slate-200 rounded-xl" />
            <div className="space-y-2">
              <div className="h-3 w-full bg-slate-200 rounded-full" />
              <div className="h-3 w-5/6 bg-slate-200 rounded-full" />
              <div className="h-3 w-2/3 bg-slate-200 rounded-full" />
            </div>
            <div className="flex flex-col sm:flex-row gap-3 mt-4">
              <div className="flex-1 h-11 bg-slate-200 rounded-xl" />
              <div className="flex-1 h-11 bg-slate-200 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
