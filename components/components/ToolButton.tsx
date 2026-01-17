// 工具栏按钮组件

export interface ToolButtonProps {
    icon: React.ReactNode;
    label: string;
    onClick: () => void;
    active?: boolean;
    small?: boolean;
}

export function ToolButton({ icon, label, onClick, active, small }: ToolButtonProps) {
    return (
        <button
            onClick={onClick}
            title={label}
            className={`flex flex-col items-center justify-center ${small ? 'p-1.5' : 'p-2'} 
                       ${active ? 'bg-[#FF4D00]/20 ring-1 ring-[#FF4D00]' : 'bg-zinc-800 hover:bg-zinc-700'} 
                       rounded transition-all duration-200`}
        >
            {icon}
            {!small && <span className="text-[10px] mt-0.5">{label}</span>}
        </button>
    );
}
