// Card Builder 类型定义

export type LayerType = "text" | "box" | "circle" | "image";

export interface Layer {
    id: string;
    type: LayerType;
    name: string;
    // 使用百分比存储位置（相对于画布）
    xPercent: number;
    yPercent: number;
    // 使用百分比存储尺寸（相对于画布宽度）
    widthPercent?: number;
    heightPercent?: number;
    content?: string;
    visible: boolean;
    // fontSize 也使用相对于画布宽度的百分比
    fontSizePercent?: number;
    // 图片源（用于画布预览）
    imageSrc?: string;
    // 图片占位符名称（用于导出代码）
    imagePlaceholder?: string;
    // 是否隐藏背景（仅当有图片时有效）
    hideBackground?: boolean;
    style: React.CSSProperties;
    gradient?: {
        enabled: boolean;
        startColor: string;
        endColor: string;
        angle: number;
        startStop: number;
        endStop: number;
    };
}



// localStorage key
export const STORAGE_KEY = 'cardbuilder-state';
