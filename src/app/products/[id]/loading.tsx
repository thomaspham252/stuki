import React from "react";

export default function ProductDetailLoading() {
  return (
    <div className="w-full bg-white min-h-screen py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 animate-pulse">
        {/* Breadcrumb skeleton */}
        <div className="h-4 w-48 bg-slate-200 rounded mb-8" />

        {/* 2 columns layout skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Gallery left */}
          <div className="lg:col-span-7 space-y-4">
            <div className="w-full aspect-[3/4] bg-slate-100 rounded-2xl" />
            <div className="grid grid-cols-4 gap-3">
              <div className="aspect-[3/4] bg-slate-100 rounded-xl" />
              <div className="aspect-[3/4] bg-slate-100 rounded-xl" />
              <div className="aspect-[3/4] bg-slate-100 rounded-xl" />
              <div className="aspect-[3/4] bg-slate-100 rounded-xl" />
            </div>
          </div>

          {/* Info right */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <div className="h-4 w-24 bg-slate-200 rounded" />
              <div className="h-7 w-3/4 bg-slate-200 rounded" />
              <div className="h-6 w-32 bg-slate-200 rounded" />
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="h-4 w-28 bg-slate-200 rounded" />
              <div className="flex gap-2">
                <div className="h-8 w-8 rounded-full bg-slate-200" />
                <div className="h-8 w-8 rounded-full bg-slate-200" />
                <div className="h-8 w-8 rounded-full bg-slate-200" />
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="h-4 w-28 bg-slate-200 rounded" />
              <div className="flex gap-2">
                <div className="h-10 w-12 rounded-lg bg-slate-200" />
                <div className="h-10 w-12 rounded-lg bg-slate-200" />
                <div className="h-10 w-12 rounded-lg bg-slate-200" />
              </div>
            </div>

            <div className="pt-6 space-y-3">
              <div className="h-12 w-full rounded-xl bg-slate-200" />
              <div className="h-12 w-full rounded-xl bg-slate-100" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
