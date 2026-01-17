// 可复用的滑块组件

import React, { memo } from 'react';

export interface SliderInputProps {
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    unit?: string;
    onChange: (value: number) => void;
    onCommit?: () => void;
}

export const SliderInput = memo(function SliderInput({ label, value, min, max, step = 1, unit = "", onChange, onCommit }: SliderInputProps) {
    return (
        <div className="space-y-1.5">
            <div className="flex justify-between items-center">
                <label className="text-xs text-zinc-400">{label}</label>
                <span className="text-xs text-zinc-500 font-mono">{value.toFixed(1)}{unit}</span>
            </div>
            <div className="flex items-center gap-2">
                <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={value}
                    onChange={(e) => onChange(parseFloat(e.target.value))}
                    onMouseUp={onCommit}
                    onKeyUp={onCommit}
                    className="flex-1 h-1.5 bg-zinc-700 rounded-full appearance-none cursor-pointer accent-[#FF4D00] 
                               [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 
                               [&::-webkit-slider-thumb]:bg-[#FF4D00] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer
                               [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(255,77,0,0.5)]
                               hover:[&::-webkit-slider-thumb]:bg-[#ff6a2b] transition-all"
                />
                <input
                    type="number"
                    value={value.toFixed(1)}
                    min={min}
                    max={max}
                    step={step}
                    onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
                    onBlur={onCommit}
                    className="w-24 bg-zinc-800 px-2 py-1 rounded text-xs text-center outline-none focus:ring-1 focus:ring-[#FF4D00]/50"
                />
            </div>
        </div>
    );
});
