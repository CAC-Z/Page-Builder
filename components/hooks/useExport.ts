"use client";

import { useState } from "react";
import { Layer } from '../types';

export interface ExportState {
    copied: boolean;
    setCopied: (copied: boolean) => void;
    isExporting: boolean;
    setIsExporting: (exporting: boolean) => void;

    copyCode: () => void;
    exportToPng: () => Promise<void>;
    exportConfig: () => void;
    importConfig: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

interface UseExportOptions {
    layers: Layer[];
    setLayers: React.Dispatch<React.SetStateAction<Layer[]>>;
    canvasWidth: number;
    setCanvasWidth: (width: number) => void;
    canvasHeight: number;
    setCanvasHeight: (height: number) => void;
    currentVW: number;
    selectedId: string | null;
    setSelectedId: (id: string | null) => void;
    addToHistory: (layers: Layer[]) => void;
    canvasRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * 管理导出功能（代码、PNG、配置）
 */
export function useExport({
    layers,
    setLayers,
    canvasWidth,
    setCanvasWidth,
    canvasHeight,
    setCanvasHeight,
    currentVW,
    selectedId,
    setSelectedId,
    addToHistory,
    canvasRef,
}: UseExportOptions): ExportState {
    const [copied, setCopied] = useState(false);
    const [isExporting, setIsExporting] = useState(false);

    // 复制代码
    const copyCode = () => {
        import('../utils/codeGenerator').then(({ generateCode }) => {
            const code = generateCode({ layers, canvasHeight, canvasWidth, currentVW });
            navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    // 导出为 PNG
    const exportToPng = async () => {
        if (!canvasRef.current || isExporting) return;

        setIsExporting(true);

        const prevSelectedId = selectedId;
        setSelectedId(null);

        await new Promise(resolve => setTimeout(resolve, 50));

        try {
            const { domToPng } = await import('modern-screenshot');
            const dataUrl = await domToPng(canvasRef.current, {
                scale: 2,
                backgroundColor: null,
            });

            const a = document.createElement('a');
            a.href = dataUrl;
            a.download = `card-${new Date().toISOString().slice(0, 10)}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);

            setIsExporting(false);
            setSelectedId(prevSelectedId);
        } catch (error) {
            console.error('导出 PNG 失败:', error);
            alert('导出失败，请重试');
            setIsExporting(false);
            setSelectedId(prevSelectedId);
        }
    };

    // 导出配置
    const exportConfig = () => {
        const config = {
            layers,
            canvasWidth,
            canvasHeight,
            savedAt: new Date().toISOString(),
            version: "1.1" // Bump version for height support
        };
        const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `card-project-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    // 导入配置
    const importConfig = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const config = JSON.parse(ev.target?.result as string);
                if (config.layers && Array.isArray(config.layers)) {
                    if (confirm('导入配置将覆盖当前所有内容，确定继续吗？')) {
                        setLayers(config.layers);
                        if (config.canvasWidth) setCanvasWidth(config.canvasWidth);

                        if (config.canvasHeight) {
                            setCanvasHeight(config.canvasHeight);
                        } else if (config.aspectRatio && config.canvasWidth) {
                            // Migration for old configs
                            setCanvasHeight(Math.round(config.canvasWidth * config.aspectRatio));
                        } else if (config.aspectRatio) {
                            // Fallback if width is missing but ratio exists (unlikely but safe)
                            setCanvasHeight(Math.round((config.canvasWidth || 1200) * config.aspectRatio));
                        }

                        setSelectedId(null);
                        addToHistory(config.layers);
                        alert('导入成功！');
                    }
                } else {
                    alert('无效的配置文件格式');
                }
            } catch (err) {
                console.error('Import failed:', err);
                alert('导入失败：文件格式错误');
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    return {
        copied,
        setCopied,
        isExporting,
        setIsExporting,
        copyCode,
        exportToPng,
        exportConfig,
        importConfig,
    };
}
