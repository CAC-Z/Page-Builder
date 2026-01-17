"use client";

import { useState, useEffect } from "react";
export interface CanvasState {
    windowWidth: number;
    canvasWidth: number;
    setCanvasWidth: (width: number) => void;
    canvasHeight: number;
    setCanvasHeight: (height: number) => void;
    showCanvasSettings: boolean;
    setShowCanvasSettings: (show: boolean) => void;
    currentVW: number;
    previewDimensions: { width: number; height: number };
}

/**
 * 管理画布尺寸和窗口宽度状态
 */
export function useCanvasState(): CanvasState {
    // 窗口宽度（用于计算 vw 比例）
    const [windowWidth, setWindowWidth] = useState(1920);

    useEffect(() => {
        const updateWindowWidth = () => setWindowWidth(window.innerWidth);
        updateWindowWidth();
        window.addEventListener('resize', updateWindowWidth);
        return () => window.removeEventListener('resize', updateWindowWidth);
    }, []);

    // 画布尺寸 - 可直接编辑
    const [canvasWidth, setCanvasWidth] = useState(1200);
    const [canvasHeight, setCanvasHeight] = useState(800);
    const [showCanvasSettings, setShowCanvasSettings] = useState(true);

    // 计算当前宽度对应的 vw 百分比
    const currentVW = (canvasWidth / windowWidth) * 100;

    // 预览尺寸就是画布尺寸
    const previewDimensions = { width: canvasWidth, height: canvasHeight };

    return {
        windowWidth,
        canvasWidth,
        setCanvasWidth,
        canvasHeight,
        setCanvasHeight,
        showCanvasSettings,
        setShowCanvasSettings,
        currentVW,
        previewDimensions,
    };
}
