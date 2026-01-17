import { Layer } from '../types';

interface GenerateCodeOptions {
    layers: Layer[];
    canvasHeight: number;
    canvasWidth: number;
    currentVW: number;
}

// 生成响应式代码
export function generateCode({ layers, canvasHeight, canvasWidth, currentVW }: GenerateCodeOptions): string {
    const aspectRatio = canvasHeight / canvasWidth;

    const layerCode = layers.filter(l => l.visible).map((layer) => {
        const styleObj: Record<string, string> = {
            position: "absolute",
            left: `\${cardWidth * ${(layer.xPercent / 100).toFixed(4)}}px`,
            top: `\${cardHeight * ${(layer.yPercent / 100).toFixed(4)}}px`,
        };

        if (layer.widthPercent !== undefined) {
            styleObj.width = `\${cardWidth * ${(layer.widthPercent / 100).toFixed(4)}}px`;
        }
        if (layer.heightPercent !== undefined) {
            styleObj.height = `\${cardWidth * ${(layer.heightPercent / 100).toFixed(4)}}px`;
        }

        // 处理字体大小
        if (layer.type === "text" && layer.fontSizePercent !== undefined) {
            styleObj.fontSize = `\${cardWidth * ${(layer.fontSizePercent / 100).toFixed(4)}}px`;
        }

        // 处理其他样式
        Object.entries(layer.style).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                // 如果开启了渐变，且是文字图层，忽略 color 属性
                if (layer.gradient?.enabled && layer.type === "text" && key === "color") {
                    return;
                }
                // 如果开启了渐变，且是形状图层，忽略 backgroundColor 属性
                if (layer.gradient?.enabled && layer.type !== "text" && key === "backgroundColor") {
                    return;
                }
                // 如果开启了隐藏背景，且是形状图层，忽略 backgroundColor 属性
                if (layer.hideBackground && layer.type !== "text" && key === "backgroundColor") {
                    return;
                }

                if (typeof value === 'number') {
                    // 数值类型保持原样，不添加引号
                    styleObj[key] = `__NUMBER__${value}`;
                } else {
                    styleObj[key] = `"${value}"`;
                }
            }
        });

        // 处理渐变 (如果隐藏背景则不处理)
        if (layer.gradient?.enabled && !layer.hideBackground) {
            const startStop = layer.gradient.startStop !== undefined ? layer.gradient.startStop : 0;
            const endStop = layer.gradient.endStop !== undefined ? layer.gradient.endStop : 100;
            const gradientValue = `linear-gradient(${layer.gradient.angle}deg, ${layer.gradient.startColor} ${startStop}%, ${layer.gradient.endColor} ${endStop}%)`;
            if (layer.type === "text") {
                styleObj.backgroundImage = `"${gradientValue}"`;
                styleObj.WebkitBackgroundClip = '"text"';
                styleObj.WebkitTextFillColor = '"transparent"';
                styleObj.backgroundClip = '"text"';
                styleObj.color = '"transparent"';
            } else {
                styleObj.background = `"${gradientValue}"`;
            }
        }

        const styleString = Object.entries(styleObj)
            .map(([key, value]) => {
                // 处理数值类型标记
                if (value.startsWith('__NUMBER__')) {
                    return `${key}: ${value.replace('__NUMBER__', '')}`;
                }
                // 如果值包含模板字符串标记 ${，用反引号包裹
                if (value.includes('${')) {
                    return `${key}: \`${value}\``;
                }
                // 如果值已经有引号包裹
                if (value.startsWith('"')) {
                    return `${key}: ${value}`;
                }
                return `${key}: "${value}"`;
            })
            .join(',\n          ');

        if (layer.type === "text") {
            return `
        <div style={{
          ${styleString}
        }}>
          ${layer.content}
        </div>`;
        } else if (layer.type === "image") {
            const imagePath = layer.imagePlaceholder || 'placeholder.jpg';
            return `
        <div style={{
          ${styleString},
          overflow: "hidden"
        }}>
          {/* 图片路径: /images/${imagePath} */}
          <img 
            src="/images/${imagePath}" 
            alt="" 
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>`;
        } else {
            // Box layer - may have image
            const hasImage = layer.imageSrc && layer.imagePlaceholder;
            const imagePath = layer.imagePlaceholder || 'placeholder.jpg';

            if (hasImage) {
                return `
        <div style={{
          ${styleString},
          overflow: "hidden"
        }}>
          {/* 图片路径: /images/${imagePath} */}
          <img 
            src="/images/${imagePath}" 
            alt="" 
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>`;
            } else {
                return `
        <div style={{
          ${styleString}
        }} />`;
            }
        }
    }).join("");

    return `"use client";

import { useState, useLayoutEffect } from 'react';

// 设计时的画布尺寸
const DESIGN_WIDTH = ${Math.round(canvasWidth)};
const DESIGN_HEIGHT = ${Math.round(canvasHeight)};
const ASPECT_RATIO = DESIGN_HEIGHT / DESIGN_WIDTH;

export function MyCard() {
  const [cardWidth, setCardWidth] = useState(DESIGN_WIDTH);
  const cardHeight = cardWidth * ASPECT_RATIO;

  // 响应式尺寸计算（可选：取消注释以启用响应式）
  // useLayoutEffect(() => {
  //   const updateSize = () => {
  //     const width = Math.max(265, window.innerWidth * ${(currentVW / 100).toFixed(4)});
  //     setCardWidth(width);
  //   };
  //   updateSize();
  //   window.addEventListener('resize', updateSize);
  //   return () => window.removeEventListener('resize', updateSize);
  // }, []);

  return (
    <div style={{
      position: 'relative',
      width: cardWidth,
      height: cardHeight,
      overflow: 'hidden',
      borderRadius: 12
    }}>
      ${layerCode}
    </div>
  );
}`;
}
