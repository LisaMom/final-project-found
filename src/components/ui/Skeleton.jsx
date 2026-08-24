import React from 'react';

export const SkeletonCard = () => {
  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm animate-pulse">
      <div className="w-full h-48 bg-slate-200" />
      <div className="p-5 flex flex-col gap-3">
        <div className="flex justify-between items-center">
          <div className="h-5 bg-slate-200 rounded-full w-20" />
          <div className="h-4 bg-slate-200 rounded-full w-24" />
        </div>
        <div className="h-6 bg-slate-200 rounded-lg w-3/4" />
        <div className="h-4 bg-slate-200 rounded-lg w-full" />
        <div className="h-4 bg-slate-200 rounded-lg w-2/3" />
        <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
          <div className="h-4 bg-slate-200 rounded-full w-28" />
          <div className="h-8 bg-slate-200 rounded-xl w-24" />
        </div>
      </div>
    </div>
  );
};

export const SkeletonText = ({ lines = 3 }) => {
  return (
    <div className="flex flex-col gap-2.5 animate-pulse w-full">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className={`h-4 bg-slate-200 rounded-lg ${
            i === lines - 1 ? 'w-2/3' : 'w-full'
          }`}
        />
      ))}
    </div>
  );
};
