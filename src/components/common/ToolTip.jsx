import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

const OFFSET = 6;

const Tooltip = ({ children, targetId, className = "" }) => {
    const [pos, setPos] = useState(null);
    const [visible, setVisible] = useState(false);

    const tooltipRef = useRef(null);

    const calculatePosition = (e) => {
        const rect = tooltipRef.current?.getBoundingClientRect();

        const tooltipWidth = rect?.width || 200;
        const tooltipHeight = rect?.height || 80;

        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;

        let x = e.clientX + OFFSET;
        let y = e.clientY + OFFSET;

        // RIGHT COLLISION → LEFT (keep 16px gap from viewport edge)
        if (x + tooltipWidth > viewportWidth - 16) {
            x = e.clientX - tooltipWidth - OFFSET;
        }

        // BOTTOM COLLISION → TOP
        if (y + tooltipHeight > viewportHeight) {
            y = e.clientY - tooltipHeight - OFFSET;
        }

        setPos({ x, y });
    };

    useEffect(() => {
        const target = document.getElementById(targetId);
        if (!target) return;

        const handleMouseEnter = (e) => {
            setVisible(true);
            setTimeout(() => calculatePosition(e), 0); // wait for render
        };

        const handleMouseMove = (e) => {
            const suppressor = e.target.closest('[data-suppress-parent-tooltip]');
            if (suppressor && target.contains(suppressor) && suppressor !== target) {
                setVisible(false);
                return;
            }
            setVisible(true);
            calculatePosition(e);
        };

        const handleMouseLeave = () => {
            setVisible(false);
            setPos(null);
        };

        target.addEventListener('mouseenter', handleMouseEnter);
        target.addEventListener('mousemove', handleMouseMove);
        target.addEventListener('mouseleave', handleMouseLeave);

        return () => {
            target.removeEventListener('mouseenter', handleMouseEnter);
            target.removeEventListener('mousemove', handleMouseMove);
            target.removeEventListener('mouseleave', handleMouseLeave);
        };
    }, [targetId]);

    if (!visible || !pos) return null;

    return createPortal(
        <div
            ref={tooltipRef}
            className={`fixed z-[9999] bg-white border border-gray-200 rounded-xl shadow-xl p-4 min-w-[200px] max-w-[360px] pointer-events-none ${className}`}
            style={{ top: pos.y, left: pos.x }}
        >
            {children}
        </div>,
        document.body
    );
};

export default Tooltip;