import React, { useEffect } from "react";
import { XIcon } from "./Icons";
import { hideScrollbar } from "../../utils/helpers";

const Modal = ({ title, onClose, children, maxWidth = 620 }) => {
    useEffect(hideScrollbar, []);

    const footer = React.Children.toArray(children).find(
        (child) => child.type === Modal.Footer
    );
    const content = React.Children.toArray(children).filter(
        (child) => child.type !== Modal.Footer
    );

    return (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white rounded-xl shadow-2xl flex flex-col w-full max-h-[90vh] overflow-hidden" style={{ maxWidth }} onClick={e => e.stopPropagation()}>
                <div className="flex-shrink-0 flex items-center justify-between p-[14px_20px] border-b border-gray-200 bg-white">
                    <h2 className="text-[15px] font-bold text-[#1e293b] m-0">{title}</h2>
                    <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
                        <XIcon size={18} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                    {content}
                </div>

                {footer && (
                    <div className="flex-shrink-0 flex justify-end gap-2 p-[10px_16px] border-t border-gray-200 bg-slate-50">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
};

Modal.Footer = ({ children }) => <>{children}</>;

export default Modal;