import Badge from "./Badge";
import LoadingState from "./LoadingState";
import { Info } from "lucide-react";
import Tooltip from "./ToolTip";
import { useId } from "react";

const DashboardCard = ({
    cardIcon,
    cardIconClass,
    cardIconStyle,
    cardTopStyle,
    title,
    subtitle,
    label,
    textLabel,
    infoText,
    cursorPointer,
    isLoading,
    children,
    ...props
}) => {
    const rawId = useId();
    const tooltipTargetId = `info-icon-${rawId.replace(/:/g, '')}`;
    const clickableClasses = cursorPointer ? 'cursor-pointer hover:shadow-md hover:border-primary transition-all duration-300 transform hover:-translate-y-1' : '';

    // Header right-rail: badge + info icon. Lives inside the bp-card-top
    // flex container (NOT absolute) so the title gets proper space to
    // wrap/truncate without colliding with the icon at narrow widths.
    const headerRight = (label || infoText) ? (
        <div className="flex-shrink-0 flex items-center gap-2 ml-3">
            {label && <Badge label={label} />}
            {infoText && (
                <>
                    <div
                        id={tooltipTargetId}
                        className="cursor-help text-gray-400 hover:text-gray-600 transition-colors"
                        data-suppress-parent-tooltip="true"
                        onMouseEnter={(e) => {
                            e.stopPropagation();
                            if (props.onMouseLeave) props.onMouseLeave(e);
                            if (props.id) document.getElementById(props.id)?.dispatchEvent(new Event('mouseleave'));
                        }}
                        onMouseLeave={(e) => {
                            e.stopPropagation();
                            if (props.onMouseMove) props.onMouseMove(e);
                            else if (props.onMouseEnter) props.onMouseEnter(e);
                            if (props.id) document.getElementById(props.id)?.dispatchEvent(new Event('mouseenter'));
                        }}
                        onMouseMove={(e) => e.stopPropagation()}
                    >
                        <Info size={16} />
                    </div>
                    <Tooltip targetId={tooltipTargetId} className="!bg-gray-900 !text-white !border-none rounded-lg shadow-xl !p-3">
                        <p className="text-xs leading-relaxed font-medium m-0">{infoText}</p>
                    </Tooltip>
                </>
            )}
        </div>
    ) : null;

    return (
        <div  {...props} className={`bp-card min-w-0 w-full relative overflow-hidden ${clickableClasses} ${props.className || ''}`}>
            {isLoading && (
                <div className="bp-card-overlay"><LoadingState minHeight="100%" size="h-8 w-8" /> </div>
            )}

            <div className={`bp-card-content h-full flex flex-col ${isLoading ? 'blur-[1px] pointer-events-none' : ''}`}>
                <div className="bp-card-top" style={{ ...cardTopStyle }}>
                    <div className="bp-card-icon-title flex-1 min-w-0">
                        {cardIcon && <span className={`bp-icon ${cardIconClass}`} style={cardIconStyle}>{cardIcon}</span>}
                        <div className={`min-w-0 ${label || textLabel ? 'flex flex-col' : ''}`}>
                            <p className="bp-card-title">{title}</p>
                            {subtitle && <p className="bp-card-sub">{subtitle}</p>}
                            {textLabel && <span className="text-xs text-gray-400">{textLabel}</span>}
                        </div>
                    </div>
                    {headerRight}
                </div>
                <div className="flex-grow">{children}</div>
            </div>
        </div>
    )
}

export default DashboardCard;