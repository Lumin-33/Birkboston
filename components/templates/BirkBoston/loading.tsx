'use client';

export default function Loading() {
  return (
    <div className="flex justify-center items-center h-full min-h-[200px]">
      <div className="flex space-x-2">
        <span className="w-3 h-3 bg-white rounded-full animate-bounce delay-0"></span>
        <span className="w-3 h-3 bg-white rounded-full animate-bounce delay-150"></span>
        <span className="w-3 h-3 bg-white rounded-full animate-bounce delay-300"></span>
      </div>
    </div>
  );
}
