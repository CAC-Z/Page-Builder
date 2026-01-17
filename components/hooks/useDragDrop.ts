"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { Layer } from '../types';

export interface DragDropState {
    isDragging: boolean;
    setIsDragging: (dragging: boolean) => void;
    dragOffset: { x: number; y: number };
    setDragOffset: (offset: { x: number; y: number }) => void;
    autoSelectEnabled: boolean;
    setAutoSelectEnabled: (enabled: boolean) => void;
    draggedLayerId: string | null;
    setDraggedLayerId: (id: string | null) => void;
    dragOverLayerId: string | null;
    setDragOverLayerId: (id: string | null) => void;

    // 画布拖拽方法
    handleMouseDown: (e: React.MouseEvent, layer?: Layer) => void;
    handleMouseMove: (e: React.MouseEvent) => void;
    handleMouseUp: () => void;

    // 图层列表拖拽方法
    handleLayerDragStart: (e: React.DragEvent, layerId: string) => void;
    handleLayerDragOver: (e: React.DragEvent, layerId: string) => void;
    handleLayerDragEnd: () => void;
}

interface UseDragDropOptions {
    layers: Layer[];
    setLayers: React.Dispatch<React.SetStateAction<Layer[]>>;
    selectedId: string | null;
    setSelectedId: (id: string | null) => void;
    addToHistory: (layers: Layer[]) => void;
    updateLayer: (id: string, updates: Partial<Layer> | { style: React.CSSProperties }) => void;
    canvasRef: React.RefObject<HTMLDivElement | null>;
    percentToPixel: (percent: number, base: 'width' | 'height') => number;
    pixelToPercent: (pixel: number, base: 'width' | 'height') => number;
    getLayerDimensions: (layer: Layer) => { width: number; height: number };
}

/**
 * 管理画布拖拽和图层列表排序
 */
export function useDragDrop({
    layers,
    setLayers,
    selectedId,
    setSelectedId,
    addToHistory,
    updateLayer,
    canvasRef,
    percentToPixel,
    pixelToPercent,
    getLayerDimensions,
}: UseDragDropOptions): DragDropState {
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [autoSelectEnabled, setAutoSelectEnabled] = useState(true);
    const spacePressedRef = useRef(false);

    // 图层列表拖拽排序状态
    const [draggedLayerId, setDraggedLayerId] = useState<string | null>(null);
    const [dragOverLayerId, setDragOverLayerId] = useState<string | null>(null);

    // 使用 ref 跟踪最新的 layers，避免闭包问题
    const layersRef = useRef(layers);
    layersRef.current = layers;
    
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.code === 'Space') {
                spacePressedRef.current = true;
                setIsDragging(false);
            }
        };
        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.code === 'Space') {
                spacePressedRef.current = false;
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, []);

    // 处理鼠标按下 - 开始拖拽
    const handleMouseDown = (e: React.MouseEvent, layer?: Layer) => {
        e.preventDefault();
        e.stopPropagation();

        let targetId = layer?.id;

        if (!autoSelectEnabled) {
            if (selectedId) {
                targetId = selectedId;
            } else {
                return;
            }
        } else {
            if (targetId) {
                setSelectedId(targetId);
            }
        }

        if (targetId) {
            setIsDragging(true);
            const targetLayer = layers.find(l => l.id === targetId);

            if (targetLayer) {
                const canvasRect = canvasRef.current?.getBoundingClientRect();
                if (canvasRect) {
                    const currentX = percentToPixel(targetLayer.xPercent, 'width');
                    const currentY = percentToPixel(targetLayer.yPercent, 'height');
                    setDragOffset({
                        x: e.clientX - canvasRect.left - currentX,
                        y: e.clientY - canvasRect.top - currentY
                    });
                }
            }
        }
    };

    // 处理鼠标移动 - 拖拽中
    const handleMouseMove = useCallback((e: React.MouseEvent) => {
        if (spacePressedRef.current || !isDragging || !selectedId) return;

        const canvasRect = canvasRef.current?.getBoundingClientRect();
        if (canvasRect) {
            const newX = e.clientX - canvasRect.left - dragOffset.x;
            const newY = e.clientY - canvasRect.top - dragOffset.y;

            const activeLayer = layersRef.current.find(l => l.id === selectedId);
            const layerSize = activeLayer ? getLayerDimensions(activeLayer) : { width: 0, height: 0 };
            const edgeThreshold = 10;
            let snappedX = newX;
            let snappedY = newY;

            if (layerSize.width > 0 && layerSize.height > 0) {
                const canvasW = canvasRect.width;
                const canvasH = canvasRect.height;

                const xEdges = [0, canvasW - layerSize.width];
                const yEdges = [0, canvasH - layerSize.height];

                let bestDeltaX = edgeThreshold + 1;
                for (const edgeX of xEdges) {
                    const delta = Math.abs(newX - edgeX);
                    if (delta <= edgeThreshold && delta < bestDeltaX) {
                        bestDeltaX = delta;
                        snappedX = edgeX;
                    }
                }

                let bestDeltaY = edgeThreshold + 1;
                for (const edgeY of yEdges) {
                    const delta = Math.abs(newY - edgeY);
                    if (delta <= edgeThreshold && delta < bestDeltaY) {
                        bestDeltaY = delta;
                        snappedY = edgeY;
                    }
                }

            }

            updateLayer(selectedId, {
                xPercent: pixelToPercent(snappedX, 'width'),
                yPercent: pixelToPercent(snappedY, 'height')
            });
        }
    }, [isDragging, selectedId, dragOffset, updateLayer, canvasRef, pixelToPercent, getLayerDimensions]);

    // 处理鼠标释放 - 结束拖拽
    const handleMouseUp = useCallback(() => {
        if (isDragging) {
            addToHistory(layersRef.current);
        }
        setIsDragging(false);
    }, [isDragging, addToHistory]);

    // 图层列表拖拽排序处理
    const handleLayerDragStart = (e: React.DragEvent, layerId: string) => {
        setDraggedLayerId(layerId);
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleLayerDragOver = (e: React.DragEvent, layerId: string) => {
        e.preventDefault();
        if (draggedLayerId && draggedLayerId !== layerId) {
            setDragOverLayerId(layerId);
        }
    };

    const handleLayerDragEnd = () => {
        if (draggedLayerId && dragOverLayerId) {
            let newLayersList: Layer[] = [];
            setLayers(prev => {
                const newLayers = [...prev];
                const draggedIndex = newLayers.findIndex(l => l.id === draggedLayerId);
                const targetIndex = newLayers.findIndex(l => l.id === dragOverLayerId);

                if (draggedIndex !== -1 && targetIndex !== -1) {
                    const [draggedLayer] = newLayers.splice(draggedIndex, 1);
                    newLayers.splice(targetIndex, 0, draggedLayer);
                }
                newLayersList = newLayers;
                return newLayers;
            });
            setTimeout(() => {
                if (newLayersList.length > 0) addToHistory(newLayersList);
            }, 0);
        }
        setDraggedLayerId(null);
        setDragOverLayerId(null);
    };

    return {
        isDragging,
        setIsDragging,
        dragOffset,
        setDragOffset,
        autoSelectEnabled,
        setAutoSelectEnabled,
        draggedLayerId,
        setDraggedLayerId,
        dragOverLayerId,
        setDragOverLayerId,
        handleMouseDown,
        handleMouseMove,
        handleMouseUp,
        handleLayerDragStart,
        handleLayerDragOver,
        handleLayerDragEnd,
    };
}
