"use client";

import { Trash2, Image as ImageIcon } from "lucide-react";

import { Layer } from '../types';
import { SliderInput } from '../components/SliderInput';

interface RightSidebarProps {
    selectedLayer: Layer | undefined;
    layers: Layer[];
    updateLayer: (id: string, updates: Partial<Layer> | { style: React.CSSProperties }) => void;
    deleteLayer: (id: string) => void;
    addToHistory: (layers: Layer[]) => void;
    canvasWidth: number;
    canvasHeight: number;
}

// 解析透明度
const parseOpacity = (opacity?: string | number): number => {
    if (typeof opacity === "number") return opacity;
    if (typeof opacity === "string") {
        const num = parseFloat(opacity);
        return isNaN(num) ? 1 : num;
    }
    return 1;
};

// 解析圆角（从样式字符串）
const parseBorderRadius = (radius?: string | number): number => {
    if (typeof radius === "number") return radius;
    if (typeof radius === "string") {
        const num = parseFloat(radius);
        return isNaN(num) ? 0 : num;
    }
    return 0;
};

export function RightSidebar({
    selectedLayer,
    layers,
    updateLayer,
    deleteLayer,
    addToHistory,
    canvasWidth,
    canvasHeight,
}: RightSidebarProps) {
    const aspectRatio = canvasHeight / canvasWidth;
    const isImageLayer = selectedLayer?.type === "image";

    return (
        <div className="w-80 border-l border-zinc-800 bg-zinc-900/50 overflow-y-auto">
            <div className="p-4 border-b border-zinc-800">
                <h2 className="text-xs font-mono uppercase tracking-widest text-zinc-500">属性面板</h2>
            </div>

            {selectedLayer ? (
                <div className="p-4 flex flex-col gap-5">
                    {/* Layer Info */}
                    <div className="space-y-2">
                        <label className="text-xs text-zinc-400">图层名称</label>
                        <input
                            type="text"
                            value={selectedLayer.name}
                            onChange={(e) => updateLayer(selectedLayer.id, { name: e.target.value })}
                            onBlur={() => addToHistory(layers)}
                            className="w-full bg-zinc-800 p-2 rounded text-sm outline-none focus:ring-1 focus:ring-[#FF4D00]/50"
                        />
                    </div>

                    {/* Position (Percentage) */}
                    <div className="space-y-3">
                        <h3 className="text-xs font-mono uppercase tracking-wide text-zinc-500 border-b border-zinc-800 pb-2">
                            位置 <span className="text-zinc-600">(相对画布)</span>
                        </h3>
                        <SliderInput
                            label="X 位置"
                            value={selectedLayer.xPercent}
                            min={-20}
                            max={120}
                            step={0.5}
                            unit="%"
                            onChange={(v) => updateLayer(selectedLayer.id, { xPercent: v })}
                            onCommit={() => addToHistory(layers)}
                        />
                        <SliderInput
                            label="Y 位置"
                            value={selectedLayer.yPercent}
                            min={-20}
                            max={100 * aspectRatio + 20} // Use calculated aspect ratio
                            step={0.5}
                            unit="%"
                            onChange={(v) => updateLayer(selectedLayer.id, { yPercent: v })}
                            onCommit={() => addToHistory(layers)}
                        />
                    </div>

                    {/* Dimensions (Box & Circle) */}
                    {(selectedLayer.type === "box" || selectedLayer.type === "circle" || selectedLayer.type === "image") && (
                        <div className="space-y-3">
                            <h3 className="text-xs font-mono uppercase tracking-wide text-zinc-500 border-b border-zinc-800 pb-2">
                                尺寸 <span className="text-zinc-600">(相对画布宽度)</span>
                            </h3>
                            <SliderInput
                                label="宽度"
                                value={selectedLayer.widthPercent || 25}
                                min={5}
                                max={100}
                                step={0.5}
                                unit="%"
                                onChange={(newW) => {
                                    const oldW = selectedLayer.widthPercent || 25;
                                    const diff = oldW - newW;
                                    updateLayer(selectedLayer.id, {
                                        widthPercent: newW,
                                        xPercent: selectedLayer.xPercent + diff / 2
                                    });
                                }}
                                onCommit={() => addToHistory(layers)}
                            />
                            <SliderInput
                                label="高度"
                                value={selectedLayer.heightPercent || 25}
                                min={5}
                                max={100 * aspectRatio} // Use calculated aspect ratio
                                step={0.5}
                                unit="%"
                                onChange={(newH) => {
                                    const oldH = selectedLayer.heightPercent || 25;
                                    const diff = oldH - newH;
                                    updateLayer(selectedLayer.id, {
                                        heightPercent: newH,
                                        yPercent: selectedLayer.yPercent + (diff / 2) / aspectRatio
                                    });
                                }}
                                onCommit={() => addToHistory(layers)}
                            />

                            {/* Image Upload */}
                            <div className="space-y-2 pt-2 border-t border-zinc-700">
                                <label className="text-xs text-zinc-400 flex items-center gap-1">
                                    <ImageIcon size={12} />
                                    {isImageLayer ? "图片" : "背景图片"}
                                </label>

                                {selectedLayer.imageSrc ? (
                                    <div className="space-y-2">
                                        <div className="relative aspect-video bg-zinc-800 rounded overflow-hidden">
                                            <img
                                                src={selectedLayer.imageSrc}
                                                alt="预览"
                                                className="w-full h-full object-cover"
                                            />
                                            <button
                                                onClick={() => updateLayer(selectedLayer.id, { imageSrc: undefined })}
                                                className="absolute top-1 right-1 p-1 bg-red-500/80 rounded text-white text-[10px]"
                                            >
                                                移除
                                            </button>
                                        </div>

                                        {/* Hide Background Toggle */}
                                        {!isImageLayer && (
                                            <button
                                                onClick={() => updateLayer(selectedLayer.id, { hideBackground: !selectedLayer.hideBackground })}
                                                className={`w-full flex items-center justify-center gap-2 p-2 rounded text-xs transition-colors ${selectedLayer.hideBackground ? 'bg-[#FF4D00] text-white' : 'bg-zinc-800 text-zinc-400 hover:text-white'}`}
                                            >
                                                {selectedLayer.hideBackground ? '显示背景' : '隐藏背景'}
                                            </button>
                                        )}

                                        <input
                                            type="text"
                                            value={selectedLayer.imagePlaceholder || ''}
                                            onChange={(e) => updateLayer(selectedLayer.id, { imagePlaceholder: e.target.value })}
                                            className="w-full bg-zinc-800 p-2 rounded text-xs outline-none focus:ring-1 focus:ring-[#FF4D00]/50"
                                            placeholder="导出时的图片路径名 (如: card-bg.jpg)"
                                        />
                                        {!selectedLayer.imagePlaceholder && (
                                            <div className="text-[10px] text-amber-500">
                                                导出代码需要填写图片路径名，否则会使用 placeholder.jpg
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <label className="block w-full p-4 border-2 border-dashed border-zinc-700 rounded cursor-pointer hover:border-[#FF4D00]/50 transition-colors text-center">
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                    const reader = new FileReader();
                                                    reader.onload = (ev) => {
                                                        updateLayer(selectedLayer.id, {
                                                            imageSrc: ev.target?.result as string,
                                                            imagePlaceholder: file.name
                                                        });
                                                    };
                                                    reader.readAsDataURL(file);
                                                }
                                            }}
                                        />
                                        <ImageIcon size={24} className="mx-auto mb-1 text-zinc-500" />
                                        <span className="text-[10px] text-zinc-500">点击上传图片</span>
                                    </label>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Text Content */}
                    {selectedLayer.type === "text" && (
                        <div className="space-y-2">
                            <h3 className="text-xs font-mono uppercase tracking-wide text-zinc-500 border-b border-zinc-800 pb-2">文本</h3>
                            <textarea
                                value={selectedLayer.content}
                                onChange={(e) => updateLayer(selectedLayer.id, { content: e.target.value })}
                                className="w-full bg-zinc-800 p-2 rounded text-sm outline-none min-h-[80px] resize-none focus:ring-1 focus:ring-[#FF4D00]/50"
                                placeholder="输入文本内容..."
                                onBlur={() => addToHistory(layers)}
                            />
                        </div>
                    )}

                    {/* Style Props */}
                    {!isImageLayer && (
                        <div className="space-y-3">
                            <h3 className="text-xs font-mono uppercase tracking-wide text-zinc-500 border-b border-zinc-800 pb-2">样式</h3>

                            {/* Fill Type Toggle */}
                            <div className="flex bg-zinc-800 p-1 rounded">
                                <button
                                    onClick={() => {
                                        const defaultGradient = { enabled: false, startColor: '#ffffff', endColor: '#999999', angle: 45, startStop: 0, endStop: 100 };
                                        updateLayer(selectedLayer.id, { gradient: { ...defaultGradient, ...selectedLayer.gradient, enabled: false } });
                                    }}
                                    className={`flex-1 text-xs py-1 rounded transition-colors ${!selectedLayer.gradient?.enabled ? 'bg-zinc-600 text-white' : 'text-zinc-400 hover:text-white'}`}
                                >
                                    纯色
                                </button>
                                <button
                                    onClick={() => {
                                        const defaultGradient = { enabled: true, startColor: '#ffffff', endColor: '#999999', angle: 45, startStop: 0, endStop: 100 };
                                        updateLayer(selectedLayer.id, { gradient: { ...defaultGradient, ...selectedLayer.gradient, enabled: true } });
                                    }}
                                    className={`flex-1 text-xs py-1 rounded transition-colors ${selectedLayer.gradient?.enabled ? 'bg-[#FF4D00] text-white' : 'text-zinc-400 hover:text-white'}`}
                                >
                                    渐变
                                </button>
                            </div>

                            {/* Color Pickers */}
                            {!selectedLayer.gradient?.enabled ? (
                                <div className="space-y-2">
                                    <label className="text-xs text-zinc-400">
                                        {selectedLayer.type === "text" ? "文字颜色" : "背景颜色"}
                                    </label>
                                    <div className="flex gap-2">
                                        <input
                                            type="color"
                                            value={(selectedLayer.style.color as string) || (selectedLayer.style.backgroundColor as string) || "#ffffff"}
                                            onChange={(e) => {
                                                const key = selectedLayer.type === "text" ? "color" : "backgroundColor";
                                                updateLayer(selectedLayer.id, { style: { [key]: e.target.value } });
                                            }}
                                            onBlur={() => addToHistory(layers)}
                                            className="w-10 h-10 rounded cursor-pointer border-0 bg-transparent"
                                        />
                                        <input
                                            type="text"
                                            value={(selectedLayer.style.color as string) || (selectedLayer.style.backgroundColor as string) || ""}
                                            onChange={(e) => {
                                                const key = selectedLayer.type === "text" ? "color" : "backgroundColor";
                                                updateLayer(selectedLayer.id, { style: { [key]: e.target.value } });
                                            }}
                                            onBlur={() => addToHistory(layers)}
                                            className="bg-zinc-800 p-2 rounded text-sm outline-none flex-1 font-mono focus:ring-1 focus:ring-[#FF4D00]/50"
                                        />
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                {/* Start Color */}
                                <div className="space-y-2">
                                    <label className="text-xs text-zinc-400">起始颜色</label>
                                    <div className="flex gap-2">
                                        <input
                                            type="color"
                                            value={selectedLayer.gradient?.startColor || "#ffffff"}
                                            onChange={(e) => updateLayer(selectedLayer.id, { gradient: { ...selectedLayer.gradient!, startColor: e.target.value } })}
                                            onBlur={() => addToHistory(layers)}
                                            className="w-10 h-10 rounded cursor-pointer border-0 bg-transparent"
                                        />
                                        <input
                                            type="text"
                                            value={selectedLayer.gradient?.startColor || ""}
                                            onChange={(e) => updateLayer(selectedLayer.id, { gradient: { ...selectedLayer.gradient!, startColor: e.target.value } })}
                                            onBlur={() => addToHistory(layers)}
                                            className="bg-zinc-800 p-2 rounded text-sm outline-none flex-1 font-mono focus:ring-1 focus:ring-[#FF4D00]/50"
                                        />
                                    </div>
                                </div>

                                {/* End Color */}
                                <div className="space-y-2">
                                    <label className="text-xs text-zinc-400">结束颜色</label>
                                    <div className="flex gap-2">
                                        <input
                                            type="color"
                                            value={selectedLayer.gradient?.endColor || "#000000"}
                                            onChange={(e) => updateLayer(selectedLayer.id, { gradient: { ...selectedLayer.gradient!, endColor: e.target.value } })}
                                            onBlur={() => addToHistory(layers)}
                                            className="w-10 h-10 rounded cursor-pointer border-0 bg-transparent"
                                        />
                                        <input
                                            type="text"
                                            value={selectedLayer.gradient?.endColor || ""}
                                            onChange={(e) => updateLayer(selectedLayer.id, { gradient: { ...selectedLayer.gradient!, endColor: e.target.value } })}
                                            onBlur={() => addToHistory(layers)}
                                            className="bg-zinc-800 p-2 rounded text-sm outline-none flex-1 font-mono focus:ring-1 focus:ring-[#FF4D00]/50"
                                        />
                                    </div>
                                </div>

                                {/* Angle */}
                                <SliderInput
                                    label="渐变角度"
                                    value={selectedLayer.gradient?.angle || 0}
                                    min={0}
                                    max={360}
                                    step={1}
                                    unit="°"
                                    onChange={(v) => updateLayer(selectedLayer.id, { gradient: { ...selectedLayer.gradient!, angle: v } })}
                                    onCommit={() => addToHistory(layers)}
                                />

                                {/* Start Stop */}
                                <SliderInput
                                    label="起始位置"
                                    value={selectedLayer.gradient?.startStop !== undefined ? selectedLayer.gradient.startStop : 0}
                                    min={0}
                                    max={100}
                                    step={1}
                                    unit="%"
                                    onChange={(v) => updateLayer(selectedLayer.id, { gradient: { ...selectedLayer.gradient!, startStop: v } })}
                                    onCommit={() => addToHistory(layers)}
                                />

                                {/* End Stop */}
                                <SliderInput
                                    label="结束位置"
                                    value={selectedLayer.gradient?.endStop !== undefined ? selectedLayer.gradient.endStop : 100}
                                    min={0}
                                    max={100}
                                    step={1}
                                    unit="%"
                                    onChange={(v) => updateLayer(selectedLayer.id, { gradient: { ...selectedLayer.gradient!, endStop: v } })}
                                    onCommit={() => addToHistory(layers)}
                                />
                                </div>
                            )}

                            {/* Opacity */}
                            <SliderInput
                                label="透明度"
                                value={parseOpacity(selectedLayer.style.opacity) * 100}
                                min={0}
                                max={100}
                                unit="%"
                                onChange={(v) => updateLayer(selectedLayer.id, { style: { opacity: v / 100 } })}
                                onCommit={() => addToHistory(layers)}
                            />
                        </div>
                    )}

                    {/* Opacity for Image */}
                    {isImageLayer && (
                        <div className="space-y-3">
                            <h3 className="text-xs font-mono uppercase tracking-wide text-zinc-500 border-b border-zinc-800 pb-2">样式</h3>
                            <SliderInput
                                label="透明度"
                                value={parseOpacity(selectedLayer.style.opacity) * 100}
                                min={0}
                                max={100}
                                unit="%"
                                onChange={(v) => updateLayer(selectedLayer.id, { style: { opacity: v / 100 } })}
                                onCommit={() => addToHistory(layers)}
                            />
                        </div>
                    )}

                    {/* Border Radius (Box & Image) */}
                    {(selectedLayer.type === "box" || selectedLayer.type === "image") && (
                        <SliderInput
                            label="圆角"
                            value={parseBorderRadius(selectedLayer.style.borderRadius)}
                            min={0}
                            max={50}
                            unit="px"
                            onChange={(v) => updateLayer(selectedLayer.id, { style: { borderRadius: `${v}px` } })}
                            onCommit={() => addToHistory(layers)}
                        />
                    )}

                    {/* Text Style */}
                    {selectedLayer.type === "text" && (
                        <div className="space-y-3">
                            <h3 className="text-xs font-mono uppercase tracking-wide text-zinc-500 border-b border-zinc-800 pb-2">字体</h3>

                            {/* Font Size (Percentage) */}
                            <SliderInput
                                label="字号 (相对画布宽度)"
                                value={selectedLayer.fontSizePercent || 6}
                                min={2}
                                max={50}
                                step={0.5}
                                unit="%"
                                onChange={(v) => updateLayer(selectedLayer.id, { fontSizePercent: v })}
                                onCommit={() => addToHistory(layers)}
                            />

                            {/* Font Weight */}
                            <div className="space-y-2">
                                <label className="text-xs text-zinc-400">字重</label>
                                <select
                                    value={(selectedLayer.style.fontWeight as string) || "normal"}
                                    onChange={(e) => updateLayer(selectedLayer.id, { style: { fontWeight: e.target.value } })}
                                    className="w-full bg-zinc-800 p-2 rounded text-sm outline-none focus:ring-1 focus:ring-[#FF4D00]/50"
                                >
                                    <option value="100">极细 (100)</option>
                                    <option value="200">特细 (200)</option>
                                    <option value="300">较细 (300)</option>
                                    <option value="normal">常规 (400)</option>
                                    <option value="500">中等 (500)</option>
                                    <option value="600">半粗 (600)</option>
                                    <option value="bold">粗体 (700)</option>
                                    <option value="800">特粗 (800)</option>
                                    <option value="900">极粗 (900)</option>
                                </select>
                            </div>


                        </div>
                    )}

                    {/* Delete Button */}
                    <div className="pt-4 border-t border-zinc-800 mt-2">
                        <button
                            onClick={() => deleteLayer(selectedLayer.id)}
                            className="w-full flex items-center justify-center gap-2 p-2.5 bg-red-900/20 text-red-500 hover:bg-red-900/40 rounded transition-colors text-sm"
                        >
                            <Trash2 size={14} />
                            删除图层
                        </button>
                    </div>

                </div>
            ) : (
                <div className="p-4">
                    <div className="text-zinc-600 text-sm text-center mt-10 space-y-2">
                        <p>请选择一个图层以编辑属性</p>
                        <p className="text-xs text-zinc-700">点击画布上的元素或从图层列表选择</p>
                    </div>
                </div>
            )}
        </div>
    );
}
