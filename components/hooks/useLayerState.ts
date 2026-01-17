"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Layer, STORAGE_KEY } from '../types';

// 默认图层
export const getDefaultLayers = (): Layer[] => [
    {
        id: "bg",
        type: "box",
        name: "背景",
        xPercent: 0,
        yPercent: 0,
        widthPercent: 100,
        heightPercent: 100 * (2 / 3), // Default to 3:2 (1200x800)
        visible: true,
        style: { backgroundColor: "#141417" },
    },
];



export interface LayerState {
    layers: Layer[];
    setLayers: React.Dispatch<React.SetStateAction<Layer[]>>;
    selectedId: string | null;
    setSelectedId: (id: string | null) => void;
    selectedLayer: Layer | undefined;
    historyIndex: number;
    historyLength: number;
    lastSaved: Date | null;
    storageWarning: string | null;
    canvasRef: React.RefObject<HTMLDivElement>;
    layerRefs: React.MutableRefObject<Map<string, HTMLDivElement>>;
    isInitialized: boolean;

    // History methods
    addToHistory: (layers: Layer[], overrides?: { canvasWidth?: number; canvasHeight?: number }) => void;
    undo: () => void;
    redo: () => void;
}

interface UseLayerStateOptions {
    canvasWidth: number;
    canvasHeight: number;
    setCanvasWidth: (width: number) => void;
    setCanvasHeight: (height: number) => void;
}

/**
 * 管理图层状态和历史记录
 */
export function useLayerState({
    canvasWidth,
    canvasHeight,
    setCanvasWidth,
    setCanvasHeight,
}: UseLayerStateOptions): LayerState {
    const [layers, setLayers] = useState<Layer[]>(getDefaultLayers());
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [isInitialized, setIsInitialized] = useState(false);

    // History State
    const [history, setHistory] = useState<Array<{ layers: Layer[]; canvasWidth: number; canvasHeight: number }>>([]);
    const [historyIndex, setHistoryIndex] = useState(-1);

    // 从 storage 初始化 - 只执行一次
    useEffect(() => {
        const init = async () => {
            try {
                const { get } = await import('idb-keyval');
                const saved = await get(STORAGE_KEY);
                if (saved) {
                    if (saved.layers) {
                        setLayers(saved.layers);
                    }
                    if (saved.canvasWidth) {
                        setCanvasWidth(saved.canvasWidth);
                    } else {
                        setCanvasWidth(1200);
                    }
                    if (saved.canvasHeight) {
                        setCanvasHeight(saved.canvasHeight);
                    } else if (saved.aspectRatio) {
                        // Migration from old aspect ratio
                        setCanvasHeight(Math.round((saved.canvasWidth || 1200) * saved.aspectRatio));
                    } else {
                        setCanvasHeight(800);
                    }
                } else {
                    setCanvasWidth(1200);
                    setCanvasHeight(800);
                }
            } catch (e) {
                console.error('Failed to load from IndexedDB:', e);
                // Fallback defaults
                setCanvasWidth(1200);
                setCanvasHeight(800);
            } finally {
                setIsInitialized(true);
            }
        };
        init();
    }, []);

    // Initialize history - 在初始化完成后
    useEffect(() => {
        if (isInitialized && history.length === 0 && layers.length > 0) {
            setHistory([{ layers: structuredClone(layers), canvasWidth, canvasHeight }]);
            setHistoryIndex(0);
        }
    }, [isInitialized, layers, canvasWidth, canvasHeight]);

    // 使用 ref 来跟踪最新的 historyIndex，避免闭包问题
    const historyIndexRef = useRef(historyIndex);
    historyIndexRef.current = historyIndex;

    const canvasWidthRef = useRef(canvasWidth);
    const canvasHeightRef = useRef(canvasHeight);
    canvasWidthRef.current = canvasWidth;
    canvasHeightRef.current = canvasHeight;

    const addToHistory = useCallback((newLayers: Layer[], overrides?: { canvasWidth?: number; canvasHeight?: number }) => {
        const currentIndex = historyIndexRef.current;
        const nextCanvasWidth = overrides?.canvasWidth ?? canvasWidthRef.current;
        const nextCanvasHeight = overrides?.canvasHeight ?? canvasHeightRef.current;
        setHistory(prev => {
            const next = prev.slice(0, currentIndex + 1);
            next.push({
                layers: structuredClone(newLayers),
                canvasWidth: nextCanvasWidth,
                canvasHeight: nextCanvasHeight
            });
            return next;
        });
        setHistoryIndex(currentIndex + 1);
    }, []);

    const undo = useCallback(() => {
        if (historyIndex > 0) {
            const newIndex = historyIndex - 1;
            setHistoryIndex(newIndex);
            const entry = history[newIndex];
            setLayers(structuredClone(entry.layers));
            setCanvasWidth(entry.canvasWidth);
            setCanvasHeight(entry.canvasHeight);
            setSelectedId(null);
        }
    }, [history, historyIndex]);

    const redo = useCallback(() => {
        if (historyIndex < history.length - 1) {
            const newIndex = historyIndex + 1;
            setHistoryIndex(newIndex);
            const entry = history[newIndex];
            setLayers(structuredClone(entry.layers));
            setCanvasWidth(entry.canvasWidth);
            setCanvasHeight(entry.canvasHeight);
            setSelectedId(null);
        }
    }, [history, historyIndex]);

    // 保存状态指示
    const [lastSaved, setLastSaved] = useState<Date | null>(null);
    const [storageWarning, setStorageWarning] = useState<string | null>(null);
    const saveTimeoutRef = useRef<number | null>(null);

    const canvasRef = useRef<HTMLDivElement>(null);
    const layerRefs = useRef<Map<string, HTMLDivElement>>(new Map());

    // 自动保存到 IndexedDB
    useEffect(() => {
        if (!isInitialized) return;

        if (saveTimeoutRef.current !== null) {
            window.clearTimeout(saveTimeoutRef.current);
        }

        saveTimeoutRef.current = window.setTimeout(async () => {
            // Save EVERYTHING including images
            const saveState = {
                layers,
                canvasWidth,
                canvasHeight,
                savedAt: new Date().toISOString()
            };

            try {
                const { set } = await import('idb-keyval');
                await set(STORAGE_KEY, saveState);
                setLastSaved(new Date());
                setStorageWarning(null);
            } catch (e) {
                console.error('Failed to save to IndexedDB:', e);
                setStorageWarning('保存失败，请检查磁盘空间');
            }
        }, 500); // Slightly longer debounce for heavier data

        return () => {
            if (saveTimeoutRef.current !== null) {
                window.clearTimeout(saveTimeoutRef.current);
            }
        };
    }, [layers, canvasWidth, canvasHeight, isInitialized]);

    // Undo Shortcut
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;

            if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'z' || e.code === 'KeyZ')) {
                if (e.shiftKey) {
                    e.preventDefault();
                    redo();
                    return;
                }
                e.preventDefault();
                undo();
                return;
            }

            if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || e.code === 'KeyY')) {
                e.preventDefault();
                redo();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [undo, redo]);

    const selectedLayer = layers.find((l) => l.id === selectedId);

    return {
        layers,
        setLayers,
        selectedId,
        setSelectedId,
        selectedLayer,
        historyIndex,
        historyLength: history.length,
        lastSaved,
        storageWarning,
        canvasRef,
        layerRefs,
        addToHistory,
        undo,
        redo,
        isInitialized,
    };
}
