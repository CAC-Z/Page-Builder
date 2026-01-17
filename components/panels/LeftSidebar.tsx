"use client";

import {
    Type,
    Square,
    AlignLeft,
    AlignRight,
    AlignVerticalJustifyCenter,
    AlignHorizontalJustifyCenter,
    AlignStartVertical,
    AlignEndVertical,
    Layers,
    ChevronUp,
    ChevronDown,
    Eye,
    EyeOff,
    Circle,
    MousePointer2,
    Image as ImageIcon,
} from "lucide-react";

import { Layer, LayerType } from '../types';
import { ToolButton } from '../components/ToolButton';

interface LeftSidebarProps {
    // 图层相关
    layers: Layer[];
    selectedId: string | null;
    setSelectedId: (id: string | null) => void;
    draggedLayerId: string | null;
    dragOverLayerId: string | null;

    // 工具操作
    autoSelectEnabled: boolean;
    setAutoSelectEnabled: (enabled: boolean) => void;
    addLayer: (type: LayerType) => void;
    alignLayer: (alignment: "left" | "center" | "right" | "top" | "middle" | "bottom") => void;
    moveLayer: (id: string, direction: "up" | "down") => void;
    toggleVisibility: (id: string) => void;
    handleLayerDragStart: (e: React.DragEvent, layerId: string) => void;
    handleLayerDragOver: (e: React.DragEvent, layerId: string) => void;
    handleLayerDragEnd: () => void;
}

export function LeftSidebar({
    layers,
    selectedId,
    setSelectedId,
    draggedLayerId,
    dragOverLayerId,
    autoSelectEnabled,
    setAutoSelectEnabled,
    addLayer,
    alignLayer,
    moveLayer,
    toggleVisibility,
    handleLayerDragStart,
    handleLayerDragOver,
    handleLayerDragEnd,
}: LeftSidebarProps) {
    return (
        <div className="w-64 border-r border-zinc-800 flex flex-col bg-zinc-900/50">
            {/* Tools Section */}
            <div className="p-3 border-b border-zinc-800">
                <h2 className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">工具箱</h2>
                <div className="grid grid-cols-4 gap-1">
                    <ToolButton
                        icon={<MousePointer2 size={14} />}
                        label={autoSelectEnabled ? "自动选择" : "锁定选择"}
                        onClick={() => setAutoSelectEnabled(!autoSelectEnabled)}
                        active={autoSelectEnabled}
                    />
                    <ToolButton
                        icon={<Type size={14} />}
                        label="文字"
                        onClick={() => addLayer("text")}
                    />
                    <ToolButton
                        icon={<Square size={14} />}
                        label="矩形"
                        onClick={() => addLayer("box")}
                    />
                    <ToolButton
                        icon={<Circle size={14} />}
                        label="圆形"
                        onClick={() => addLayer("circle")}
                    />
                    <ToolButton
                        icon={<ImageIcon size={14} />}
                        label="图片"
                        onClick={() => addLayer("image")}
                    />
                </div>
            </div>

            {/* Alignment Tools */}
            <div className="p-4 border-b border-zinc-800">
                <h2 className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-3">对齐画布</h2>
                <div className="grid grid-cols-6 gap-1">
                    <ToolButton
                        icon={<AlignLeft size={14} />}
                        label="左对齐"
                        onClick={() => alignLayer("left")}
                        small
                    />
                    <ToolButton
                        icon={<AlignHorizontalJustifyCenter size={14} />}
                        label="水平居中"
                        onClick={() => alignLayer("center")}
                        small
                    />
                    <ToolButton
                        icon={<AlignRight size={14} />}
                        label="右对齐"
                        onClick={() => alignLayer("right")}
                        small
                    />
                    <ToolButton
                        icon={<AlignStartVertical size={14} />}
                        label="顶部对齐"
                        onClick={() => alignLayer("top")}
                        small
                    />
                    <ToolButton
                        icon={<AlignVerticalJustifyCenter size={14} />}
                        label="垂直居中"
                        onClick={() => alignLayer("middle")}
                        small
                    />
                    <ToolButton
                        icon={<AlignEndVertical size={14} />}
                        label="底部对齐"
                        onClick={() => alignLayer("bottom")}
                        small
                    />
                </div>
            </div>

            {/* Layers List */}
            <div className="flex-1 overflow-y-auto p-4">
                <h2 className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-3 flex items-center gap-2">
                    <Layers size={12} />
                    图层列表
                    <span className="text-[10px] text-zinc-600 font-normal">(可拖拽排序)</span>
                </h2>
                <div className="space-y-1">
                    {[...layers].reverse().map((layer) => (
                        <div
                            key={layer.id}
                            draggable
                            onDragStart={(e) => handleLayerDragStart(e, layer.id)}
                            onDragOver={(e) => handleLayerDragOver(e, layer.id)}
                            onDragEnd={handleLayerDragEnd}
                            onClick={() => setSelectedId(layer.id)}
                            className={`flex items-center gap-2 p-2 rounded cursor-grab transition-all
                                       ${selectedId === layer.id
                                    ? 'bg-[#FF4D00]/20 ring-1 ring-[#FF4D00]'
                                    : 'bg-zinc-800/50 hover:bg-zinc-700/50'}
                                       ${draggedLayerId === layer.id ? 'opacity-50' : ''}
                                       ${dragOverLayerId === layer.id ? 'ring-2 ring-blue-500' : ''}`}
                        >
                            <button
                                onClick={(e) => { e.stopPropagation(); toggleVisibility(layer.id); }}
                                className="text-zinc-400 hover:text-white"
                            >
                                {layer.visible ? <Eye size={14} /> : <EyeOff size={14} />}
                            </button>
                            <span className="text-xs flex-1 truncate">{layer.name}</span>
                            <div className="flex gap-0.5">
                                <button
                                    onClick={(e) => { e.stopPropagation(); moveLayer(layer.id, "up"); }}
                                    className="p-0.5 text-zinc-400 hover:text-white"
                                >
                                    <ChevronUp size={12} />
                                </button>
                                <button
                                    onClick={(e) => { e.stopPropagation(); moveLayer(layer.id, "down"); }}
                                    className="p-0.5 text-zinc-400 hover:text-white"
                                >
                                    <ChevronDown size={12} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
