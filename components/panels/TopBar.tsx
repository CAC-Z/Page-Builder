"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, ImageDown, RotateCw, Trash2, Undo, Upload } from "lucide-react";

import { Layer } from "../types";

interface TopBarProps {
    windowWidth: number;
    canvasWidth: number;
    setCanvasWidth: (width: number) => void;
    canvasHeight: number;
    setCanvasHeight: (height: number) => void;
    showCanvasSettings: boolean;
    setShowCanvasSettings: (show: boolean) => void;
    currentVW: number;
    previewDimensions: { width: number; height: number };
    layers: Layer[];
    addToHistory: (layers: Layer[], overrides?: { canvasWidth?: number; canvasHeight?: number }) => void;
    remapLayersForCanvas: (nextWidth: number, nextHeight: number) => Layer[];
    copied: boolean;
    copyCode: () => void;
    isExporting: boolean;
    exportToPng: () => void;
    exportConfig: () => void;
    importConfig: (e: React.ChangeEvent<HTMLInputElement>) => void;
    historyIndex: number;
    historyLength: number;
    undo: () => void;
    redo: () => void;
    resetToDefault: () => void;
    lastSaved: Date | null;
    storageWarning: string | null;
}

type MenuKey = "file" | "edit" | "view" | "help" | null;

export function TopBar({
    windowWidth,
    canvasWidth,
    setCanvasWidth,
    canvasHeight,
    setCanvasHeight,
    showCanvasSettings,
    setShowCanvasSettings,
    currentVW,
    previewDimensions,
    layers,
    addToHistory,
    remapLayersForCanvas,
    copied,
    copyCode,
    isExporting,
    exportToPng,
    exportConfig,
    importConfig,
    historyIndex,
    historyLength,
    undo,
    redo,
    resetToDefault,
    lastSaved,
    storageWarning,
}: TopBarProps) {
    const [openMenu, setOpenMenu] = useState<MenuKey>(null);
    const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
    const applyingPresetRef = useRef(false);
    const lastRemappedRef = useRef<Layer[] | null>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const canUndo = historyIndex > 0;
    const canRedo = historyIndex < historyLength - 1;

    const handleCanvasWidthCommit = () => {
        addToHistory(lastRemappedRef.current ?? layers, { canvasWidth, canvasHeight });
    };

    const handleCanvasHeightCommit = () => {
        addToHistory(lastRemappedRef.current ?? layers, { canvasWidth, canvasHeight });
    };

    const applyPreset = (nextWidth: number, nextHeight: number, presetId: string) => {
        applyingPresetRef.current = true;
        const remapped = remapLayersForCanvas(nextWidth, nextHeight);
        lastRemappedRef.current = remapped;
        setCanvasWidth(nextWidth);
        setCanvasHeight(nextHeight);
        addToHistory(remapped, { canvasWidth: nextWidth, canvasHeight: nextHeight });
        setSelectedPreset(presetId);
        setTimeout(() => {
            applyingPresetRef.current = false;
        }, 0);
    };

    const handleWidthChange = (value: number) => {
        if (!applyingPresetRef.current) {
            setSelectedPreset(null);
        }
        const remapped = remapLayersForCanvas(value, canvasHeight);
        lastRemappedRef.current = remapped;
        setCanvasWidth(value);
    };

    const handleHeightChange = (value: number) => {
        if (!applyingPresetRef.current) {
            setSelectedPreset(null);
        }
        const remapped = remapLayersForCanvas(canvasWidth, value);
        lastRemappedRef.current = remapped;
        setCanvasHeight(value);
    };

    useEffect(() => {
        const handleClick = (e: MouseEvent) => {
            if (!menuRef.current || menuRef.current.contains(e.target as Node)) return;
            setOpenMenu(null);
        };
        window.addEventListener("mousedown", handleClick);
        return () => window.removeEventListener("mousedown", handleClick);
    }, []);

    const toggleMenu = (key: MenuKey) => {
        setOpenMenu(prev => (prev === key ? null : key));
    };

    return (
        <div className="h-10 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur flex items-center px-3 relative z-50">
            {openMenu && (
                <div
                    className="fixed inset-0 z-40 bg-transparent pointer-events-auto"
                    onMouseDown={() => setOpenMenu(null)}
                    onClick={() => setOpenMenu(null)}
                />
            )}
            <div ref={menuRef} className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-zinc-500">
                <div className="relative">
                    <button
                        className={`px-2 py-1 rounded hover:text-white transition-colors ${openMenu === "file" ? "bg-zinc-800 text-white" : ""}`}
                        onClick={() => toggleMenu("file")}
                    >
                        文件
                    </button>
                    {openMenu === "file" && (
                        <div
                            className="absolute left-0 mt-2 w-64 bg-zinc-900 border border-zinc-800 rounded p-2 shadow-xl z-60"
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button
                                onClick={copyCode}
                                className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-zinc-800 text-zinc-200"
                            >
                                {copied ? <Check size={12} /> : <Copy size={12} />}
                                {copied ? "已复制代码" : "导出代码"}
                            </button>
                            <button
                                onClick={exportToPng}
                                disabled={isExporting}
                                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-zinc-800 text-zinc-200 ${isExporting ? "opacity-60 cursor-wait" : ""}`}
                            >
                                <ImageDown size={12} />
                                {isExporting ? "导出中..." : "导出 PNG"}
                            </button>
                            <button
                                onClick={exportConfig}
                                className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-zinc-800 text-zinc-200"
                            >
                                <Download size={12} />
                                导出配置 (JSON)
                            </button>
                            <label className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-zinc-800 text-zinc-200 cursor-pointer">
                                <Upload size={12} />
                                导入配置
                                <input type="file" accept=".json" className="hidden" onChange={importConfig} />
                            </label>
                            {(lastSaved || storageWarning) && (
                                <div className="mt-2 border-t border-zinc-800 pt-2 text-[10px] text-zinc-500">
                                    {lastSaved && <div>✓ 已自动保存 {lastSaved.toLocaleTimeString()}</div>}
                                    {storageWarning && <div className="text-amber-500">⚠ {storageWarning}</div>}
                                    <div className="text-zinc-600 italic">注意：图片会保存，可能占用较多存储空间</div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="relative">
                    <button
                        className={`px-2 py-1 rounded hover:text-white transition-colors ${openMenu === "edit" ? "bg-zinc-800 text-white" : ""}`}
                        onClick={() => toggleMenu("edit")}
                    >
                        编辑
                    </button>
                    {openMenu === "edit" && (
                        <div
                            className="absolute left-0 mt-2 w-56 bg-zinc-900 border border-zinc-800 rounded p-2 shadow-xl z-60"
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button
                                onClick={undo}
                                disabled={!canUndo}
                                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded ${canUndo ? "hover:bg-zinc-800 text-zinc-200" : "text-zinc-600 cursor-not-allowed"}`}
                            >
                                <Undo size={12} />
                                撤回
                            </button>
                            <button
                                onClick={redo}
                                disabled={!canRedo}
                                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded ${canRedo ? "hover:bg-zinc-800 text-zinc-200" : "text-zinc-600 cursor-not-allowed"}`}
                            >
                                <RotateCw size={12} />
                                重做
                            </button>
                            <div className="my-1 border-t border-zinc-800" />
                            <button
                                onClick={resetToDefault}
                                className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-zinc-800 text-zinc-200"
                            >
                                <Trash2 size={12} />
                                清空重置
                            </button>
                        </div>
                    )}
                </div>

                <div className="relative">
                    <button
                        className={`px-2 py-1 rounded hover:text-white transition-colors ${openMenu === "view" ? "bg-zinc-800 text-white" : ""}`}
                        onClick={() => toggleMenu("view")}
                    >
                        视图
                    </button>
                    {openMenu === "view" && (
                        <div
                            className="absolute left-0 mt-2 w-80 bg-zinc-900 border border-zinc-800 rounded p-3 shadow-xl z-60"
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button
                                onClick={() => setShowCanvasSettings(!showCanvasSettings)}
                                className="w-full flex items-center justify-between px-3 py-2 rounded bg-zinc-800/70 hover:bg-zinc-800 text-zinc-100 text-sm"
                            >
                                <span>画布设置</span>
                                <span className="text-xs text-zinc-400 font-mono">
                                    {Math.round(previewDimensions.width)} × {Math.round(previewDimensions.height)}
                                </span>
                            </button>
                            {showCanvasSettings && (
                                <div className="mt-2 space-y-3 p-3 bg-zinc-900 rounded">
                                    <div className="flex items-center justify-between text-xs text-zinc-500 bg-zinc-950/60 px-3 py-2 rounded">
                                        <span>当前屏幕: {windowWidth}px</span>
                                        <span className="text-[#FF4D00]">= {currentVW.toFixed(1)}vw</span>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="text-xs text-zinc-500 font-mono uppercase tracking-widest">自定义</div>
                                        <div className="flex items-center justify-between text-xs text-zinc-400">
                                            <span>画布宽度</span>
                                            <span className="font-mono text-zinc-500">{canvasWidth.toFixed(1)}px</span>
                                        </div>
                                        <input
                                            type="range"
                                            min={200}
                                            max={2000}
                                            step={1}
                                            value={canvasWidth}
                                            onChange={(e) => handleWidthChange(parseFloat(e.target.value))}
                                            onMouseUp={handleCanvasWidthCommit}
                                            onKeyUp={handleCanvasWidthCommit}
                                            className="w-full h-1.5 bg-zinc-700 rounded-full appearance-none cursor-pointer accent-[#FF4D00]
                                                       [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3
                                                       [&::-webkit-slider-thumb]:bg-[#FF4D00] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer
                                                       [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(255,77,0,0.5)]
                                                       hover:[&::-webkit-slider-thumb]:bg-[#ff6a2b] transition-all"
                                        />
                                        <input
                                            type="number"
                                            value={canvasWidth.toFixed(1)}
                                            min={200}
                                            max={2000}
                                            step={1}
                                            onChange={(e) => handleWidthChange(parseFloat(e.target.value) || 0)}
                                            onBlur={handleCanvasWidthCommit}
                                            className="w-full bg-zinc-800 px-3 py-2 rounded text-sm text-center outline-none focus:ring-1 focus:ring-[#FF4D00]/50"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between text-xs text-zinc-400">
                                            <span>画布高度</span>
                                            <span className="font-mono text-zinc-500">{canvasHeight.toFixed(1)}px</span>
                                        </div>
                                        <input
                                            type="range"
                                            min={200}
                                            max={2000}
                                            step={1}
                                            value={canvasHeight}
                                            onChange={(e) => handleHeightChange(parseFloat(e.target.value))}
                                            onMouseUp={handleCanvasHeightCommit}
                                            onKeyUp={handleCanvasHeightCommit}
                                            className="w-full h-1.5 bg-zinc-700 rounded-full appearance-none cursor-pointer accent-[#FF4D00]
                                                       [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3
                                                       [&::-webkit-slider-thumb]:bg-[#FF4D00] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer
                                                       [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(255,77,0,0.5)]
                                                       hover:[&::-webkit-slider-thumb]:bg-[#ff6a2b] transition-all"
                                        />
                                        <input
                                            type="number"
                                            value={canvasHeight.toFixed(1)}
                                            min={200}
                                            max={2000}
                                            step={1}
                                            onChange={(e) => handleHeightChange(parseFloat(e.target.value) || 0)}
                                            onBlur={handleCanvasHeightCommit}
                                            className="w-full bg-zinc-800 px-3 py-2 rounded text-sm text-center outline-none focus:ring-1 focus:ring-[#FF4D00]/50"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <div className="text-xs text-zinc-500 font-mono uppercase tracking-widest">常用预设</div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                onClick={() => applyPreset(1440, 900, "desktop")}
                                                className={`text-sm px-3 py-2 rounded transition-colors ${selectedPreset === "desktop"
                                                    ? "bg-zinc-700 text-white"
                                                    : "bg-zinc-800 hover:bg-zinc-700 text-zinc-200"}`}
                                            >
                                                Desktop (1440x900)
                                            </button>
                                            <button
                                                onClick={() => applyPreset(1920, 1080, "desktop-lg")}
                                                className={`text-sm px-3 py-2 rounded transition-colors ${selectedPreset === "desktop-lg"
                                                    ? "bg-zinc-700 text-white"
                                                    : "bg-zinc-800 hover:bg-zinc-700 text-zinc-200"}`}
                                            >
                                                1080P (1920x1080)
                                            </button>
                                            <button
                                                onClick={() => applyPreset(375, 667, "mobile")}
                                                className={`text-sm px-3 py-2 rounded transition-colors ${selectedPreset === "mobile"
                                                    ? "bg-zinc-700 text-white"
                                                    : "bg-zinc-800 hover:bg-zinc-700 text-zinc-200"}`}
                                            >
                                                Mobile (375x667)
                                            </button>
                                            <button
                                                onClick={() => applyPreset(390, 844, "mobile-lg")}
                                                className={`text-sm px-3 py-2 rounded transition-colors ${selectedPreset === "mobile-lg"
                                                    ? "bg-zinc-700 text-white"
                                                    : "bg-zinc-800 hover:bg-zinc-700 text-zinc-200"}`}
                                            >
                                                iPhone 14 (390x844)
                                            </button>
                                            <button
                                                onClick={() => applyPreset(1080, 1080, "social-sq")}
                                                className={`text-sm px-3 py-2 rounded transition-colors ${selectedPreset === "social-sq"
                                                    ? "bg-zinc-700 text-white"
                                                    : "bg-zinc-800 hover:bg-zinc-700 text-zinc-200"}`}
                                            >
                                                Instagram (1:1)
                                            </button>
                                            <button
                                                onClick={() => applyPreset(1080, 1350, "social-port")}
                                                className={`text-sm px-3 py-2 rounded transition-colors ${selectedPreset === "social-port"
                                                    ? "bg-zinc-700 text-white"
                                                    : "bg-zinc-800 hover:bg-zinc-700 text-zinc-200"}`}
                                            >
                                                Portrait (4:5)
                                            </button>
                                        </div>
                                    </div>
                                    <p className="text-[11px] text-zinc-600 leading-relaxed">
                                        选择预设将自动调整画布尺寸
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="relative">
                    <button
                        className={`px-2 py-1 rounded hover:text-white transition-colors ${openMenu === "help" ? "bg-zinc-800 text-white" : ""}`}
                        onClick={() => toggleMenu("help")}
                    >
                        帮助
                    </button>
                    {openMenu === "help" && (
                        <div
                            className="absolute left-0 mt-2 w-56 bg-zinc-900 border border-zinc-800 rounded p-2 shadow-xl z-60 text-[11px] text-zinc-400"
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="px-2 py-1.5">快捷键</div>
                            <div className="px-2 py-1 text-zinc-500">撤回: Ctrl+Z</div>
                            <div className="px-2 py-1 text-zinc-500">重做: Ctrl+Shift+Z / Ctrl+Y</div>
                            <div className="px-2 py-1 text-zinc-500">复制: Ctrl+C</div>
                            <div className="px-2 py-1 text-zinc-500">粘贴: Ctrl+V</div>
                            <div className="px-2 py-1 text-zinc-500">快速复制: Ctrl+D</div>
                            <div className="px-2 py-1 text-zinc-500">抓手拖动: 空格 / 按住滚轮</div>
                            <div className="px-2 py-1 text-zinc-500">重置视图: 双击空格</div>
                            <div className="px-2 py-1 text-zinc-500">缩放画布: 鼠标滚轮</div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
