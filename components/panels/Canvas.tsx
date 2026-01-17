"use client";

import React, { useMemo, useEffect, useState, useRef, useLayoutEffect } from 'react';
import { Layer } from '../types';

interface CanvasProps {
    canvasRef: React.RefObject<HTMLDivElement>;
    layerRefs: React.MutableRefObject<Map<string, HTMLDivElement>>;
    previewDimensions: { width: number; height: number };
    layers: Layer[];
    selectedId: string | null;
    setSelectedId: (id: string | null) => void;
    isDragging: boolean;
    autoSelectEnabled: boolean;
    handleMouseDown: (e: React.MouseEvent, layer?: Layer) => void;
    percentToPixel: (percent: number, base: 'width' | 'height') => number;
}

export function Canvas({
    canvasRef,
    layerRefs,
    previewDimensions,
    layers,
    selectedId,
    setSelectedId,
    isDragging,
    autoSelectEnabled,
    handleMouseDown,
    percentToPixel,
}: CanvasProps) {
    // Memoize 可见图层列表，避免每次渲染都重新过滤
    const visibleLayers = useMemo(() => layers.filter(l => l.visible), [layers]);
    const guideX = useMemo(() => {
        const w = previewDimensions.width;
        const max = Math.max(0, w - 1);
        return [0, w / 2, max];
    }, [previewDimensions.width]);
    const guideY = useMemo(() => {
        const h = previewDimensions.height;
        const max = Math.max(0, h - 1);
        return [0, h / 2, max];
    }, [previewDimensions.height]);
    const containerRef = useRef<HTMLDivElement>(null);
    const [spacePressed, setSpacePressed] = useState(false);
    const [isPanning, setIsPanning] = useState(false);
    const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
    const [isCentering, setIsCentering] = useState(false);
    const panStartRef = useRef({ x: 0, y: 0, startX: 0, startY: 0 });
    const [scale, setScale] = useState(1);
    const [zoomPercent, setZoomPercent] = useState(100);
    const [showZoom, setShowZoom] = useState(false);
    const zoomTimeoutRef = useRef<number | null>(null);
    const lastSpaceRef = useRef<number | null>(null);
    const hasPannedRef = useRef(false);
    const getContainerMetrics = () => {
        if (!containerRef.current) return null;
        const rect = containerRef.current.getBoundingClientRect();
        const style = window.getComputedStyle(containerRef.current);
        const padLeft = parseFloat(style.paddingLeft || '0');
        const padRight = parseFloat(style.paddingRight || '0');
        const padTop = parseFloat(style.paddingTop || '0');
        const padBottom = parseFloat(style.paddingBottom || '0');
        return { rect, padLeft, padRight, padTop, padBottom };
    };
    const centerView = (scaleOverride?: number) => {
        const metrics = getContainerMetrics();
        if (!metrics) return;
        const { rect, padLeft, padRight, padTop, padBottom } = metrics;
        const availableWidth = rect.width - padLeft - padRight;
        const availableHeight = rect.height - padTop - padBottom;
        const nextScale = scaleOverride ?? scale;
        setPanOffset({
            x: (availableWidth - previewDimensions.width * nextScale) / 2,
            y: (availableHeight - previewDimensions.height * nextScale) / 2,
        });
    };
    const minScale = 0.25;
    const maxScale = 2;

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
                return;
            }
            if (e.code === 'Space') {
                if (e.repeat) return;
                e.preventDefault();
                const now = Date.now();
                if (lastSpaceRef.current && now - lastSpaceRef.current < 300) {
                    setScale(1);
                    setZoomPercent(100);
                    hasPannedRef.current = false;
                    setIsCentering(true);
                    requestAnimationFrame(() => centerView(1));
                    lastSpaceRef.current = null;
                    return;
                }
                lastSpaceRef.current = now;
                setSpacePressed(true);
            }
        };
        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.code === 'Space') {
                e.preventDefault();
                setSpacePressed(false);
                setIsPanning(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, []);

    useLayoutEffect(() => {
        if (!containerRef.current) return;
        if (!hasPannedRef.current) {
            setIsCentering(true);
        }
    }, [previewDimensions.width, previewDimensions.height]);

    useLayoutEffect(() => {
        if (!isCentering) return;
        requestAnimationFrame(() => {
            centerView();
            setIsCentering(false);
        });
    }, [isCentering, scale, previewDimensions.width, previewDimensions.height]);

    useEffect(() => {
        if (!containerRef.current) return;
        const handleResize = () => {
            if (!hasPannedRef.current) {
                centerView();
            }
        };
        const observer = new ResizeObserver(handleResize);
        observer.observe(containerRef.current);
        window.addEventListener('resize', handleResize);
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', handleResize);
        };
    }, [previewDimensions.width, previewDimensions.height, scale]);

    const handlePanStart = (e: React.MouseEvent) => {
        if (!spacePressed && e.button !== 1) return;
        e.preventDefault();
        const metrics = getContainerMetrics();
        if (!metrics) return;
        const { rect, padLeft, padTop } = metrics;
        const startX = e.clientX - rect.left - padLeft;
        const startY = e.clientY - rect.top - padTop;
        setIsPanning(true);
        hasPannedRef.current = true;
        panStartRef.current = {
            x: panOffset.x,
            y: panOffset.y,
            startX,
            startY,
        };
    };

    const handlePanMove = (e: React.MouseEvent) => {
        if (!isPanning) return;
        const metrics = getContainerMetrics();
        if (!metrics) return;
        const { rect, padLeft, padTop } = metrics;
        const currentX = e.clientX - rect.left - padLeft;
        const currentY = e.clientY - rect.top - padTop;
        const dx = currentX - panStartRef.current.startX;
        const dy = currentY - panStartRef.current.startY;
        setPanOffset({
            x: panStartRef.current.x + dx,
            y: panStartRef.current.y + dy,
        });
    };

    const handlePanEnd = () => {
        setIsPanning(false);
    };

    const handleWheel = (e: React.WheelEvent) => {
        const metrics = getContainerMetrics();
        if (!metrics) return;
        e.preventDefault();

        const { rect, padLeft, padTop } = metrics;
        const mouseX = e.clientX - rect.left - padLeft;
        const mouseY = e.clientY - rect.top - padTop;

        const zoomDelta = e.deltaY > 0 ? 0.9 : 1.1;
        const nextScale = Math.min(maxScale, Math.max(minScale, scale * zoomDelta));
        if (nextScale === scale) return;

        const worldX = (mouseX - panOffset.x) / scale;
        const worldY = (mouseY - panOffset.y) / scale;

        setPanOffset({
            x: mouseX - worldX * nextScale,
            y: mouseY - worldY * nextScale,
        });
        setScale(nextScale);
        setZoomPercent(Math.round(nextScale * 100));
        setShowZoom(true);
        if (zoomTimeoutRef.current !== null) {
            window.clearTimeout(zoomTimeoutRef.current);
        }
        zoomTimeoutRef.current = window.setTimeout(() => {
            setShowZoom(false);
        }, 800);
    };

    return (
        <div
            ref={containerRef}
            className={`flex-1 bg-[radial-gradient(#333_1px,transparent_1px)] bg-[size:20px_20px] overflow-hidden p-10 relative ${spacePressed ? "cursor-grab" : "cursor-default"} ${isPanning ? "cursor-grabbing" : ""}`}
            onClick={() => setSelectedId(null)}
            onMouseDown={handlePanStart}
            onMouseMove={handlePanMove}
            onMouseUp={handlePanEnd}
            onMouseLeave={handlePanEnd}
            onWheelCapture={handleWheel}
        >
            <div
                className="relative"
                style={{
                    transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${scale})`,
                    transformOrigin: '0 0',
                    width: previewDimensions.width,
                    height: previewDimensions.height,
                }}
            >
                {/* Canvas Area */}
                <div
                    ref={canvasRef}
                    className="relative shadow-2xl ring-1 ring-zinc-800"
                    style={{
                        width: previewDimensions.width,
                        height: previewDimensions.height,
                        transition: 'width 0.3s ease, height 0.3s ease'
                    }}
                    onMouseDown={(e) => {
                        if (spacePressed || e.button === 1) return;
                        handleMouseDown(e);
                    }}
                    onClick={(e) => {
                        e.stopPropagation();
                        if (autoSelectEnabled) {
                            setSelectedId(null);
                        }
                    }}
                >
                    {isDragging && (
                        <div className="absolute inset-0 pointer-events-none">
                            {guideX.map((x) => (
                                <div
                                    key={`guide-x-${x}`}
                                className="absolute top-0 bottom-0 w-px bg-white/30"
                                    style={{ left: `${x}px` }}
                                />
                            ))}
                            {guideY.map((y) => (
                                <div
                                    key={`guide-y-${y}`}
                                className="absolute left-0 right-0 h-px bg-white/30"
                                    style={{ top: `${y}px` }}
                                />
                            ))}
                        </div>
                    )}
                    {visibleLayers.map((layer) => {
                        const x = percentToPixel(layer.xPercent, 'width');
                        const y = percentToPixel(layer.yPercent, 'height');
                        const width = layer.widthPercent !== undefined
                            ? percentToPixel(layer.widthPercent, 'width')
                            : undefined;
                        const height = layer.heightPercent !== undefined
                            ? percentToPixel(layer.heightPercent, 'width') // 高度也基于宽度比例
                            : undefined;
                        const fontSize = layer.fontSizePercent !== undefined
                            ? `${previewDimensions.width * (layer.fontSizePercent / 100)}px`
                            : undefined;

                        // Calculate gradient style
                        const finalStyle: React.CSSProperties = { ...layer.style };

                        if (layer.hideBackground) {
                            delete finalStyle.backgroundColor;
                        }

                        if (layer.gradient?.enabled && !layer.hideBackground && layer.type !== 'image') {
                            const startStop = layer.gradient.startStop !== undefined ? layer.gradient.startStop : 0;
                            const endStop = layer.gradient.endStop !== undefined ? layer.gradient.endStop : 100;
                            const gradientValue = `linear-gradient(${layer.gradient.angle}deg, ${layer.gradient.startColor} ${startStop}%, ${layer.gradient.endColor} ${endStop}%)`;
                            if (layer.type === 'text') {
                                finalStyle.backgroundImage = gradientValue;
                                finalStyle.WebkitBackgroundClip = 'text';
                                finalStyle.WebkitTextFillColor = 'transparent';
                                finalStyle.backgroundClip = 'text';
                                finalStyle.color = 'transparent';
                            } else {
                                finalStyle.background = gradientValue;
                                // Remove conflicting backgroundColor when using background shorthand
                                delete finalStyle.backgroundColor;
                            }
                        }

                        return (
                            <div
                                key={layer.id}
                            ref={(el) => {
                                if (el) {
                                    layerRefs.current.set(layer.id, el);
                                } else {
                                    layerRefs.current.delete(layer.id);
                                }
                            }}
                            onMouseDown={(e) => {
                                if (spacePressed || e.button === 1) return;
                                handleMouseDown(e, layer);
                            }}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    // 只有在自动选择开启时，点击才触发选择
                                    // (拖拽开始时已经处理了 selectedId 的更新，这里主要是防止点击事件冒泡或处理纯点击)
                                    if (autoSelectEnabled) {
                                        setSelectedId(layer.id);
                                    }
                                }}
                                style={{
                                    position: "absolute",
                                    left: x,
                                    top: y,
                                    width: width,
                                    height: height,
                                    fontSize: fontSize,
                                    ...finalStyle,
                                    boxSizing: "border-box",
                                    outline: selectedId === layer.id ? "2px solid #FF4D00" : "none",
                                    outlineOffset: "1px",
                                    cursor: isDragging && selectedId === layer.id ? "grabbing" : "grab",
                                    overflow: "hidden",
                                }}
                            >
                                {layer.type === "text" ? layer.content : null}
                                {(layer.type === "box" || layer.type === "circle" || layer.type === "image") && layer.imageSrc && (
                                    <img
                                        src={layer.imageSrc}
                                        alt=""
                                        style={{
                                            width: '100%',
                                            height: '100%',
                                            objectFit: 'cover',
                                            pointerEvents: 'none'
                                        }}
                                    />
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
            {showZoom && (
                <div className="absolute right-4 bottom-4 px-2 py-1 rounded bg-zinc-900/80 text-xs text-zinc-200 border border-zinc-800">
                    {zoomPercent}%
                </div>
            )}
        </div>
    );
}
