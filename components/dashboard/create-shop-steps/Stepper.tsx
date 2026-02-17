"use client";
export function Stepper({ current, steps }: { current: number; steps: string[] }) {
  return (
    <div className="flex justify-between mb-6">
      {steps.map((s, i) => (
        <div key={s} className="flex-1 flex flex-col items-center">
          <div
            className={`rounded-full w-8 h-8 flex items-center justify-center font-bold transition-all duration-200 ${
              i < current
                ? "bg-green-500 text-white scale-110"
                : i === current
                ? "bg-[#13C49B] text-white scale-105 shadow-lg"
                : "bg-gray-200 text-gray-500"
            }`}
          >
            {i + 1}
          </div>
          <span className={`text-xs mt-1 text-center ${i === current ? "font-semibold text-[#13C49B]" : "text-gray-500"}`}>
            {s}
          </span>
        </div>
      ))}
    </div>
  );
}
