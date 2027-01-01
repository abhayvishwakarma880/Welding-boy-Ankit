export default function ProductsLoading() {
  return (
    <main className="min-h-screen bg-slate-50 font-sans">
      {/* Breadcrumb strip skeleton */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-3">
          <div className="h-4 w-36 bg-slate-200 rounded-full animate-pulse" />
        </div>
      </div>

      <section className="py-14 px-6 md:px-12">
        <div className="max-w-7xl mx-auto">
          {/* Heading skeleton */}
          <div className="flex flex-col items-center gap-3 mb-8 animate-pulse">
            <div className="w-12 h-[3px] bg-slate-200 rounded-full" />
            <div className="h-8 w-52 bg-slate-200 rounded-full" />
            <div className="h-3.5 w-44 bg-slate-200 rounded-full" />
          </div>

          {/* Search skeleton */}
          <div className="h-10 max-w-md mx-auto bg-slate-200 rounded-xl mb-6 animate-pulse" />

          {/* Mobile chips skeleton */}
          <div className="flex lg:hidden gap-2 mb-6 overflow-hidden">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-7 w-20 bg-slate-200 rounded-full shrink-0 animate-pulse" />
            ))}
          </div>

          {/* 4-col desktop layout */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
            {/* Sidebar skeleton */}
            <aside className="hidden lg:block lg:col-span-1 bg-white border border-slate-200/80 rounded-xl p-4 space-y-2.5 animate-pulse">
              <div className="h-4 w-24 bg-slate-200 rounded-full mb-3" />
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="h-9 w-full bg-slate-100 rounded-lg" />
              ))}
            </aside>

            {/* 3-col products skeleton */}
            <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-white border border-slate-200/70 rounded-xl overflow-hidden animate-pulse"
                >
                  <div className="h-48 bg-slate-200" />
                  <div className="p-4 flex flex-col gap-3">
                    <div className="h-4 w-4/5 bg-slate-200 rounded-full" />
                    <div className="h-3 w-full bg-slate-200 rounded-full" />
                    <div className="h-4 w-1/3 bg-slate-200 rounded-full" />
                    <div className="flex gap-2 mt-1">
                      <div className="flex-1 h-8 bg-slate-200 rounded-lg" />
                      <div className="flex-1 h-8 bg-slate-200 rounded-lg" />
                      <div className="w-8 h-8 bg-slate-200 rounded-lg" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
