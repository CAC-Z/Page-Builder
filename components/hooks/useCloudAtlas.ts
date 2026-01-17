"use client";

/**
 * useCloudAtlas - 组合所有子 hooks 的入口
 * 
 * 拆分后的子 hooks：
 * - useCanvasState      - 画布尺寸和窗口宽度
 * - useLayerState       - 图层状态和历史记录
 * - useLayerOperations  - 图层 CRUD 和对齐操作
 * - useDragDrop         - 画布拖拽和图层排序
 * - useExport           - 导出功能（代码/PNG/配置）
 */


import { Layer, LayerType } from '../types';
import { useCanvasState, CanvasState } from './useCanvasState';
import { useLayerState, LayerState } from './useLayerState';
import { useLayerOperations, LayerOperations } from './useLayerOperations';
import { useDragDrop, DragDropState } from './useDragDrop';
import { useExport, ExportState } from './useExport';

// Re-export for backwards compatibility
export { getDefaultLayers } from './useLayerState';

export interface UseCloudAtlasReturn extends
    Omit<CanvasState, 'setResponsiveWidth'>,
    LayerState,
    Omit<LayerOperations, 'percentToPixel' | 'pixelToPercent' | 'getLayerDimensions'>,
    DragDropState,
    ExportState {
    // 额外需要暴露的方法
    percentToPixel: (percent: number, base: 'width' | 'height') => number;
    pixelToPercent: (pixel: number, base: 'width' | 'height') => number;
    getLayerDimensions: (layer: Layer) => { width: number; height: number };
    remapLayersForCanvas: (nextWidth: number, nextHeight: number) => Layer[];
}

export function useCloudAtlas(): UseCloudAtlasReturn {
    // 画布状态
    const canvasState = useCanvasState();

    // 图层状态 - 现在会自动从 localStorage 初始化
    const layerState = useLayerState({
        canvasWidth: canvasState.canvasWidth,
        canvasHeight: canvasState.canvasHeight,
        setCanvasWidth: canvasState.setCanvasWidth,
        setCanvasHeight: canvasState.setCanvasHeight,
    });

    // 图层操作
    const layerOps = useLayerOperations({
        layers: layerState.layers,
        setLayers: layerState.setLayers,
        selectedId: layerState.selectedId,
        setSelectedId: layerState.setSelectedId,
        addToHistory: layerState.addToHistory,
        previewDimensions: canvasState.previewDimensions,
        windowWidth: canvasState.windowWidth,
        setCanvasWidth: canvasState.setCanvasWidth,
        setCanvasHeight: canvasState.setCanvasHeight,
        layerRefs: layerState.layerRefs,
    });

    // 拖拽功能
    const dragDrop = useDragDrop({
        layers: layerState.layers,
        setLayers: layerState.setLayers,
        selectedId: layerState.selectedId,
        setSelectedId: layerState.setSelectedId,
        addToHistory: layerState.addToHistory,
        updateLayer: layerOps.updateLayer,
        canvasRef: layerState.canvasRef,
        percentToPixel: layerOps.percentToPixel,
        pixelToPercent: layerOps.pixelToPercent,
        getLayerDimensions: layerOps.getLayerDimensions,
    });

    // 导出功能
    const exportFns = useExport({
        layers: layerState.layers,
        setLayers: layerState.setLayers,
        canvasWidth: canvasState.canvasWidth,
        setCanvasWidth: canvasState.setCanvasWidth,
        canvasHeight: canvasState.canvasHeight,
        setCanvasHeight: canvasState.setCanvasHeight,
        currentVW: canvasState.currentVW,
        selectedId: layerState.selectedId,
        setSelectedId: layerState.setSelectedId,
        addToHistory: layerState.addToHistory,
        canvasRef: layerState.canvasRef,
    });

    return {
        // Canvas State
        windowWidth: canvasState.windowWidth,
        canvasWidth: canvasState.canvasWidth,
        setCanvasWidth: canvasState.setCanvasWidth,
        canvasHeight: canvasState.canvasHeight,
        setCanvasHeight: canvasState.setCanvasHeight,
        showCanvasSettings: canvasState.showCanvasSettings,
        setShowCanvasSettings: canvasState.setShowCanvasSettings,
        currentVW: canvasState.currentVW,
        previewDimensions: canvasState.previewDimensions,

        // Layer State
        layers: layerState.layers,
        setLayers: layerState.setLayers,
        selectedId: layerState.selectedId,
        setSelectedId: layerState.setSelectedId,
        selectedLayer: layerState.selectedLayer,
        historyIndex: layerState.historyIndex,
        historyLength: layerState.historyLength,
        lastSaved: layerState.lastSaved,
        storageWarning: layerState.storageWarning,
        canvasRef: layerState.canvasRef,
        layerRefs: layerState.layerRefs,
        addToHistory: layerState.addToHistory,
        undo: layerState.undo,
        redo: layerState.redo,
        isInitialized: layerState.isInitialized,

        // Layer Operations
        addLayer: layerOps.addLayer,
        updateLayer: layerOps.updateLayer,
        deleteLayer: layerOps.deleteLayer,
        moveLayer: layerOps.moveLayer,
        toggleVisibility: layerOps.toggleVisibility,
        copyLayer: layerOps.copyLayer,
        pasteLayer: layerOps.pasteLayer,
        duplicateLayer: layerOps.duplicateLayer,
        remapLayersForCanvas: layerOps.remapLayersForCanvas,
        alignLayer: layerOps.alignLayer,
        resetToDefault: layerOps.resetToDefault,
        getLayerDimensions: layerOps.getLayerDimensions,
        percentToPixel: layerOps.percentToPixel,
        pixelToPercent: layerOps.pixelToPercent,

        // Drag & Drop
        isDragging: dragDrop.isDragging,
        setIsDragging: dragDrop.setIsDragging,
        dragOffset: dragDrop.dragOffset,
        setDragOffset: dragDrop.setDragOffset,
        autoSelectEnabled: dragDrop.autoSelectEnabled,
        setAutoSelectEnabled: dragDrop.setAutoSelectEnabled,
        draggedLayerId: dragDrop.draggedLayerId,
        setDraggedLayerId: dragDrop.setDraggedLayerId,
        dragOverLayerId: dragDrop.dragOverLayerId,
        setDragOverLayerId: dragDrop.setDragOverLayerId,
        handleMouseDown: dragDrop.handleMouseDown,
        handleMouseMove: dragDrop.handleMouseMove,
        handleMouseUp: dragDrop.handleMouseUp,
        handleLayerDragStart: dragDrop.handleLayerDragStart,
        handleLayerDragOver: dragDrop.handleLayerDragOver,
        handleLayerDragEnd: dragDrop.handleLayerDragEnd,

        // Export
        copied: exportFns.copied,
        setCopied: exportFns.setCopied,
        isExporting: exportFns.isExporting,
        setIsExporting: exportFns.setIsExporting,
        copyCode: exportFns.copyCode,
        exportToPng: exportFns.exportToPng,
        exportConfig: exportFns.exportConfig,
        importConfig: exportFns.importConfig,
    };
}
