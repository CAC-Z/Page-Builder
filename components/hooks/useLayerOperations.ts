"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { Layer, LayerType } from '../types';
import { getDefaultLayers } from './useLayerState';

export interface LayerOperations {
    addLayer: (type: LayerType) => void;
    updateLayer: (id: string, updates: Partial<Layer> | { style: React.CSSProperties }) => void;
    deleteLayer: (id: string) => void;
    moveLayer: (id: string, direction: "up" | "down") => void;
    toggleVisibility: (id: string) => void;
    copyLayer: (layerId?: string) => void;
    pasteLayer: () => void;
    duplicateLayer: () => void;
    remapLayersForCanvas: (nextWidth: number, nextHeight: number) => Layer[];
    alignLayer: (alignment: "left" | "center" | "right" | "top" | "middle" | "bottom") => void;
    resetToDefault: () => void;
    getLayerDimensions: (layer: Layer) => { width: number; height: number };
    percentToPixel: (percent: number, base: 'width' | 'height') => number;
    pixelToPercent: (pixel: number, base: 'width' | 'height') => number;
}

interface UseLayerOperationsOptions {
    layers: Layer[];
    setLayers: React.Dispatch<React.SetStateAction<Layer[]>>;
    selectedId: string | null;
    setSelectedId: (id: string | null) => void;
    addToHistory: (layers: Layer[]) => void;
    previewDimensions: { width: number; height: number };
    windowWidth: number;
    setCanvasWidth: (width: number) => void;
    setCanvasHeight: (height: number) => void;
    layerRefs: React.MutableRefObject<Map<string, HTMLDivElement>>;
}

/**
 * 图层操作逻辑（增删改查、对齐等）
 */
export function useLayerOperations({
    layers,
    setLayers,
    selectedId,
    setSelectedId,
    addToHistory,
    previewDimensions,
    windowWidth,
    setCanvasWidth,
    setCanvasHeight,
    layerRefs,
}: UseLayerOperationsOptions): LayerOperations {

    // 将百分比转换为像素值
    const percentToPixel = useCallback((percent: number, base: 'width' | 'height') => {
        const baseValue = base === 'width' ? previewDimensions.width : previewDimensions.height;
        return (percent / 100) * baseValue;
    }, [previewDimensions.width, previewDimensions.height]);

    // 将像素值转换为百分比
    const pixelToPercent = useCallback((pixel: number, base: 'width' | 'height') => {
        const baseValue = base === 'width' ? previewDimensions.width : previewDimensions.height;
        return (pixel / baseValue) * 100;
    }, [previewDimensions.width, previewDimensions.height]);

    // 使用 ref 来跟踪最新的 layers，避免闭包问题
    const layersRef = React.useRef(layers);
    layersRef.current = layers;

    const addLayer = useCallback((type: LayerType) => {
        const currentLayers = layersRef.current;
        const count = currentLayers.filter(l => l.type === type).length + 1;
        const newLayer: Layer = {
            id: Math.random().toString(36).substr(2, 9),
            type,
            name: type === "text"
                ? `文字 ${count}`
                : type === "circle"
                    ? `圆形 ${count}`
                    : type === "image"
                        ? `图片 ${count}`
                        : `矩形 ${count}`,
            xPercent: 10,
            yPercent: 10,
            visible: true,
            style: {},
        };

        if (type === "text") {
            newLayer.content = "新文本";
            newLayer.fontSizePercent = 6;
            newLayer.style = {
                color: "#ffffff",
                fontWeight: "normal",
                fontFamily: "Inter, system-ui, sans-serif",
                opacity: 1,
                whiteSpace: "pre-wrap"
            };
            newLayer.gradient = {
                enabled: false,
                startColor: "#ffffff",
                endColor: "#999999",
                angle: 45,
                startStop: 0,
                endStop: 100
            };
        } else if (type === "box") {
            newLayer.widthPercent = 25;
            newLayer.heightPercent = 25;
            newLayer.style = {
                backgroundColor: "#FF4D00",
                borderRadius: "0px",
                opacity: 1
            };
            newLayer.gradient = {
                enabled: false,
                startColor: "#FF4D00",
                endColor: "#FF8800",
                angle: 45,
                startStop: 0,
                endStop: 100
            };
        } else if (type === "circle") {
            newLayer.widthPercent = 20;
            newLayer.heightPercent = 20;
            newLayer.style = {
                backgroundColor: "#FF4D00",
                borderRadius: "50%",
                opacity: 1
            };
            newLayer.gradient = {
                enabled: false,
                startColor: "#FF4D00",
                endColor: "#FF8800",
                angle: 45,
                startStop: 0,
                endStop: 100
            };
        } else if (type === "image") {
            newLayer.widthPercent = 30;
            newLayer.heightPercent = 30;
            newLayer.style = {
                borderRadius: "0px",
                opacity: 1
            };
        }

        const newLayers = [...currentLayers, newLayer];
        setLayers(newLayers);
        setSelectedId(newLayer.id);
        addToHistory(newLayers);
    }, [setLayers, setSelectedId, addToHistory]);

    const updateLayer = useCallback((id: string, updates: Partial<Layer> | { style: React.CSSProperties }) => {
        setLayers(prev => prev.map((l) => {
            if (l.id !== id) return l;
            if ('style' in updates && Object.keys(updates).length === 1) {
                return { ...l, style: { ...l.style, ...updates.style } };
            }
            return { ...l, ...updates };
        }));
    }, [setLayers]);

    const deleteLayer = useCallback((id: string) => {
        const currentLayers = layersRef.current;
        const newLayers = currentLayers.filter((l) => l.id !== id);
        setLayers(newLayers);
        setSelectedId(null);
        addToHistory(newLayers);
    }, [setLayers, setSelectedId, addToHistory]);

    // 使用 ref 来跟踪 selectedId，避免 useEffect 闭包问题
    const selectedIdRef = React.useRef(selectedId);
    selectedIdRef.current = selectedId;

    const clipboardRef = useRef<Layer | null>(null);
    const clipboardKey = 'cardbuilder-layer-clipboard';

    const createLayerId = () => Math.random().toString(36).slice(2, 9);

    const readClipboard = (): Layer | null => {
        if (clipboardRef.current) return clipboardRef.current;
        if (typeof window === 'undefined') return null;
        try {
            const raw = window.localStorage.getItem(clipboardKey);
            if (!raw) return null;
            const parsed = JSON.parse(raw) as Layer;
            clipboardRef.current = parsed;
            return parsed;
        } catch (error) {
            console.error('Failed to read clipboard:', error);
            return null;
        }
    };

    const copyLayer = useCallback((layerId?: string) => {
        const currentLayers = layersRef.current;
        const id = layerId || selectedIdRef.current;
        if (!id) return;
        const target = currentLayers.find(layer => layer.id === id);
        if (!target) return;
        const copy = structuredClone(target);
        clipboardRef.current = copy;
        if (typeof window !== 'undefined') {
            try {
                window.localStorage.setItem(clipboardKey, JSON.stringify(copy));
            } catch (error) {
                console.error('Failed to write clipboard:', error);
            }
        }
    }, []);

    const pasteLayer = useCallback(() => {
        const source = readClipboard();
        if (!source) return;
        const offsetX = pixelToPercent(10, 'width');
        const offsetY = pixelToPercent(10, 'height');
        const newLayer = structuredClone(source);
        newLayer.id = createLayerId();
        newLayer.name = `${source.name} 副本`;
        newLayer.xPercent = source.xPercent + offsetX;
        newLayer.yPercent = source.yPercent + offsetY;
        const newLayers = [...layersRef.current, newLayer];
        setLayers(newLayers);
        setSelectedId(newLayer.id);
        addToHistory(newLayers);
    }, [addToHistory, pixelToPercent, setLayers, setSelectedId]);

    const duplicateLayer = useCallback(() => {
        const id = selectedIdRef.current;
        if (!id) return;
        copyLayer(id);
        pasteLayer();
    }, [copyLayer, pasteLayer]);

    const remapLayersForCanvas = useCallback((nextWidth: number, nextHeight: number) => {
        const currentWidth = previewDimensions.width;
        const currentHeight = previewDimensions.height;
        if (currentWidth === 0 || currentHeight === 0 || nextWidth === 0) {
            return layersRef.current;
        }

        const nextLayers = layersRef.current.map(layer => {
            const xPx = (layer.xPercent / 100) * currentWidth;
            const yPx = (layer.yPercent / 100) * currentHeight;
            const widthPx = layer.widthPercent !== undefined ? (layer.widthPercent / 100) * currentWidth : undefined;
            const heightPx = layer.heightPercent !== undefined ? (layer.heightPercent / 100) * currentWidth : undefined;
            const fontPx = layer.fontSizePercent !== undefined ? (layer.fontSizePercent / 100) * currentWidth : undefined;

            const currentCenterX = currentWidth / 2;
            const currentCenterY = currentHeight / 2;
            const nextCenterX = nextWidth / 2;
            const nextCenterY = nextHeight / 2;

            const layerWidthPx = widthPx ?? 0;
            const layerHeightPx = heightPx ?? 0;
            const layerCenterX = xPx + layerWidthPx / 2;
            const layerCenterY = yPx + layerHeightPx / 2;
            const offsetX = layerCenterX - currentCenterX;
            const offsetY = layerCenterY - currentCenterY;

            const nextLayerCenterX = nextCenterX + offsetX;
            const nextLayerCenterY = nextCenterY + offsetY;
            const nextXpx = nextLayerCenterX - layerWidthPx / 2;
            const nextYpx = nextLayerCenterY - layerHeightPx / 2;

            return {
                ...layer,
                xPercent: (nextXpx / nextWidth) * 100,
                yPercent: (nextYpx / nextHeight) * 100,
                widthPercent: widthPx !== undefined ? (widthPx / nextWidth) * 100 : undefined,
                heightPercent: heightPx !== undefined ? (heightPx / nextWidth) * 100 : undefined,
                fontSizePercent: fontPx !== undefined ? (fontPx / nextWidth) * 100 : undefined,
            };
        });

        setLayers(nextLayers);
        return nextLayers;
    }, [previewDimensions.height, previewDimensions.width, setLayers]);

    // 键盘删除快捷键
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;

            const currentSelectedId = selectedIdRef.current;
            if ((e.key === 'Delete' || e.key === 'Backspace') && currentSelectedId) {
                if (currentSelectedId !== 'bg') {
                    deleteLayer(currentSelectedId);
                }
            }

            if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'c' || e.code === 'KeyC')) {
                e.preventDefault();
                copyLayer();
                return;
            }

            if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'v' || e.code === 'KeyV')) {
                e.preventDefault();
                pasteLayer();
                return;
            }

            if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'd' || e.code === 'KeyD')) {
                e.preventDefault();
                duplicateLayer();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [deleteLayer, copyLayer, pasteLayer, duplicateLayer]);

    // 移动图层顺序
    const moveLayer = useCallback((id: string, direction: "up" | "down") => {
        const currentLayers = layersRef.current;
        const index = currentLayers.findIndex(l => l.id === id);
        if (index === -1) return;

        const newLayers = [...currentLayers];
        const targetIndex = direction === "up" ? index + 1 : index - 1;

        if (targetIndex < 0 || targetIndex >= currentLayers.length) return;

        [newLayers[index], newLayers[targetIndex]] = [newLayers[targetIndex], newLayers[index]];
        setLayers(newLayers);
        addToHistory(newLayers);
    }, [setLayers, addToHistory]);

    // 获取图层实际尺寸
    const getLayerDimensions = (layer: Layer): { width: number; height: number } => {
        if (layer.widthPercent !== undefined && layer.heightPercent !== undefined) {
            return {
                width: percentToPixel(layer.widthPercent, 'width'),
                height: percentToPixel(layer.heightPercent, 'width')
            };
        }

        const element = layerRefs.current.get(layer.id);
        if (element) {
            const rect = element.getBoundingClientRect();
            return { width: rect.width, height: rect.height };
        }

        return { width: 0, height: 0 };
    };

    // 对齐功能
    const alignLayer = (alignment: "left" | "center" | "right" | "top" | "middle" | "bottom") => {
        if (!selectedId) return;
        const layer = layers.find(l => l.id === selectedId);
        if (!layer) return;

        const { width: layerWidth, height: layerHeight } = getLayerDimensions(layer);
        const layerWidthPercent = pixelToPercent(layerWidth, 'width');
        const layerHeightPercent = pixelToPercent(layerHeight, 'height');

        let newXPercent = layer.xPercent;
        let newYPercent = layer.yPercent;

        switch (alignment) {
            case "left":
                newXPercent = 0;
                break;
            case "center":
                newXPercent = (100 - layerWidthPercent) / 2;
                break;
            case "right":
                newXPercent = 100 - layerWidthPercent;
                break;
            case "top":
                newYPercent = 0;
                break;
            case "middle":
                newYPercent = (100 - layerHeightPercent) / 2;
                break;
            case "bottom":
                newYPercent = 100 - layerHeightPercent;
                break;
        }

        updateLayer(selectedId, { xPercent: newXPercent, yPercent: newYPercent });
        const newLayers = layers.map(l => l.id === selectedId ? { ...l, xPercent: newXPercent, yPercent: newYPercent } : l);
        addToHistory(newLayers);
    };

    // 切换图层可见性
    const toggleVisibility = (id: string) => {
        const currentLayers = layersRef.current;
        const newLayers = currentLayers.map(layer => {
            if (layer.id !== id) return layer;
            return { ...layer, visible: !layer.visible };
        });
        setLayers(newLayers);
        addToHistory(newLayers);
    };

    // 重置为默认状态
    const resetToDefault = () => {
        if (confirm('确定要清空所有内容并重新开始吗？')) {
            setLayers(getDefaultLayers());
            setCanvasWidth(1200);
            setCanvasHeight(800);
            setSelectedId(null);
        }
    };

    return {
        addLayer,
        updateLayer,
        deleteLayer,
        moveLayer,
        toggleVisibility,
        copyLayer,
        pasteLayer,
        duplicateLayer,
        remapLayersForCanvas,
        alignLayer,
        resetToDefault,
        getLayerDimensions,
        percentToPixel,
        pixelToPercent,
    };
}
