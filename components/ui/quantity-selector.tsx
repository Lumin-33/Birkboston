"use client";

import React from "react";
import { Minus, Plus } from "lucide-react";

interface QuantitySelectorProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}

const QuantitySelector: React.FC<QuantitySelectorProps> = ({
  value,
  onChange,
  min = 1,
  max = 10,
}) => {
  const decrease = () => {
    if (value > min) onChange(value - 1);
  };

  const increase = () => {
    if (value < max) onChange(value + 1);
  };

  return (
    <div className="flex items-center">
      <button
        onClick={decrease}
        disabled={value <= min}
        className={`
          w-10 h-10 flex items-center justify-center border border-gray-200
          ${value <= min 
            ? 'text-gray-300 cursor-not-allowed' 
            : 'text-gray-700 hover:border-gray-400'}
          transition-colors duration-200
        `}
        aria-label="Diminuer la quantité"
      >
        <Minus size={16} />
      </button>

      <div className="w-10 h-10 flex items-center justify-center border-t border-b border-gray-200 text-sm font-medium">
        {value}
      </div>

      <button
        onClick={increase}
        disabled={value >= max}
        className={`
          w-10 h-10 flex items-center justify-center border border-gray-200
          ${value >= max 
            ? 'text-gray-300 cursor-not-allowed' 
            : 'text-gray-700 hover:border-gray-400'}
          transition-colors duration-200
        `}
        aria-label="Augmenter la quantité"
      >
        <Plus size={16} />
      </button>
    </div>
  );
};

export default QuantitySelector;