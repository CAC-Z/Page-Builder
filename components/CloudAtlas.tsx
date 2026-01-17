"use client";

/**
 * CloudAtlas - 可视化页面设计与云图构建器
 * 
 * 拆分后的模块结构：
 * - types.ts           - 类型定义 (Layer, LayerType)
 * - components/        - 通用 UI 组件 (SliderInput, ToolButton)
 * - hooks/             - 自定义 Hooks (useCloudAtlas)
 * - panels/            - 面板组件 (LeftSidebar, RightSidebar, Canvas)
 * - utils/             - 工具函数 (codeGenerator)
 */

import { useCloudAtlas } from './hooks/useCloudAtlas';
import { LeftSidebar, RightSidebar, Canvas, TopBar } from './panels';

export function CloudAtlas() {
    const builder = useCloudAtlas();

    return (
        <div className="flex flex-col h-screen bg-zinc-950 text-white overflow-hidden font-sans select-none">
            <TopBar
                windowWidth={builder.windowWidth}
                canvasWidth={builder.canvasWidth}
                setCanvasWidth={builder.setCanvasWidth}
                canvasHeight={builder.canvasHeight}
                setCanvasHeight={builder.setCanvasHeight}
                showCanvasSettings={builder.showCanvasSettings}
                setShowCanvasSettings={builder.setShowCanvasSettings}
                currentVW={builder.currentVW}
                previewDimensions={builder.previewDimensions}
                layers={builder.layers}
                addToHistory={builder.addToHistory}
                remapLayersForCanvas={builder.remapLayersForCanvas}
                copied={builder.copied}
                copyCode={builder.copyCode}
                isExporting={builder.isExporting}
                exportToPng={builder.exportToPng}
                exportConfig={builder.exportConfig}
                importConfig={builder.importConfig}
                historyIndex={builder.historyIndex}
                historyLength={builder.historyLength}
                undo={builder.undo}
                redo={builder.redo}
                resetToDefault={builder.resetToDefault}
                lastSaved={builder.lastSaved}
                storageWarning={builder.storageWarning}
            />
            <div
                className={`flex-1 flex relative z-0 overflow-hidden min-h-0 transition-opacity duration-200 ${builder.isInitialized ? "opacity-100" : "opacity-0"}`}
                onMouseMove={builder.handleMouseMove}
                onMouseUp={builder.handleMouseUp}
                onMouseLeave={builder.handleMouseUp}
            >
                {/* Sidebar - Tools & Layers */}
                <LeftSidebar
                    layers={builder.layers}
                    selectedId={builder.selectedId}
                    setSelectedId={builder.setSelectedId}
                    draggedLayerId={builder.draggedLayerId}
                    dragOverLayerId={builder.dragOverLayerId}
                    autoSelectEnabled={builder.autoSelectEnabled}
                    setAutoSelectEnabled={builder.setAutoSelectEnabled}
                    addLayer={builder.addLayer}
                    alignLayer={builder.alignLayer}
                    moveLayer={builder.moveLayer}
                    toggleVisibility={builder.toggleVisibility}
                    handleLayerDragStart={builder.handleLayerDragStart}
                    handleLayerDragOver={builder.handleLayerDragOver}
                    handleLayerDragEnd={builder.handleLayerDragEnd}
                />

                {/* Main Workspace */}
                <Canvas
                    canvasRef={builder.canvasRef}
                    layerRefs={builder.layerRefs}
                    previewDimensions={builder.previewDimensions}
                    layers={builder.layers}
                    selectedId={builder.selectedId}
                    setSelectedId={builder.setSelectedId}
                    isDragging={builder.isDragging}
                    autoSelectEnabled={builder.autoSelectEnabled}
                    handleMouseDown={builder.handleMouseDown}
                    percentToPixel={builder.percentToPixel}
                />

                {/* Right Sidebar - Properties */}
                <RightSidebar
                    selectedLayer={builder.selectedLayer}
                    layers={builder.layers}
                    updateLayer={builder.updateLayer}
                    deleteLayer={builder.deleteLayer}
                    addToHistory={builder.addToHistory}
                    canvasWidth={builder.canvasWidth}
                    canvasHeight={builder.canvasHeight}
                />
            </div>
        </div>
    );
}
