import React, { useEffect } from "react";
import { XIcon } from "./Icons";
import { hideScrollbar } from "../../utils/helpers";

const SidePanel = ({ title, subtitle, onClose, children }) => {
    useEffect(hideScrollbar, []);

    const footer = React.Children.toArray(children).find(
        (child) => child.type === SidePanel.Footer
    );

    const content = React.Children.toArray(children).filter(
        (child) => child.type !== SidePanel.Footer
    );

    return (
        <div className="bp-panel-overlay fixed inset-0 bg-black/20 z-[50] h-[100vh]" onClick={onClose}>
            <div className="bp-panel flex flex-col h-full w-[380px] bg-white ml-auto shadow-xl" onClick={e => e.stopPropagation()}>
                <div className="flex-shrink-0 flex justify-between items-center p-[16px_18px_12px] border-b border-[#e5e7eb]">
                    <div className="w-full">
                        <div className="flex items-center gap-2 mb-[2px]">
                            <span className="text-[15px] font-bold text-[#111827]">{title}</span>
                            <button onClick={onClose} className="bp-panel-close ml-auto">
                                <XIcon size={20} />
                            </button>
                        </div>
                        {subtitle && <div className="text-[13px] text-[#374151]">{subtitle}</div>}
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto">{content}</div>

                {footer && (
                    <div className="flex-shrink-0 p-[12px_18px] border-t border-[#e5e7eb] bg-white flex gap-2">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
};

SidePanel.Footer = ({ children }) => <>{children}</>;

export default SidePanel;