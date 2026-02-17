'use client';

import React, { useState } from 'react';

interface SizeSelectorProps {
  sizes: string[];
  onChange: (size: string) => void;
}

const SizeSelector: React.FC<SizeSelectorProps> = ({ sizes, onChange }) => {
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  const handleSizeClick = (size: string) => {
    setSelectedSize(size);
    onChange(size);
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium">Taille</label>
      <div className="flex flex-wrap gap-1">
        {sizes.map((size) => (
          <button
            key={size}
            className={`
              w-10 h-10 flex items-center justify-center 
              border transition-all duration-200 rounded-md font-medium
              ${selectedSize === size 
                ? 'border-black bg-black text-white' 
                : 'border-gray-200 hover:border-gray-400 text-gray-800'
              }
            `}
            onClick={() => handleSizeClick(size)}
            aria-pressed={selectedSize === size}
            type="button"
          >
            {size}
          </button>
        ))}
      </div>
    </div>
  );
};

export default SizeSelector;