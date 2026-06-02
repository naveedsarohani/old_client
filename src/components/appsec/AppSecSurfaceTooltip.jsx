import Tooltip from "../common/ToolTip";

const Row = ({ label, value, ok, warn }) => (
    <div className="flex justify-between items-center text-[11px]">
        <span className="text-gray-500">{label}</span>
        <span className={`font-bold ${ok ? 'text-success' : warn ? 'text-medium' : 'text-critical'}`}>
            {value}
        </span>
    </div>
);

const AppSecSurfaceTooltip = ({
    targetId,
    liveAssets = 0,
    apiCount = 0,
    exposedPaths = 0,
}) => (
    <Tooltip targetId={targetId}>
        <div className="space-y-2.5 w-max" style={{ minWidth: '220px' }}>
            <div className="flex justify-between items-center border-b border-gray-100 pb-2 mb-1">
                <span className="text-[12px] font-bold text-gray-700">Attack Surface Overview</span>
            </div>

            <Row
                label="Live subdomains discovered"
                value={`${liveAssets} live`}
                ok={liveAssets === 0}
                warn={liveAssets < 15}
            />
    

            <div className="border-t border-gray-100 pt-2 mt-1 space-y-1.5">
                <Row
                    label="Exposed sensitive paths"
                    value={exposedPaths === 0 ? 'None found' : `${exposedPaths} exposed`}
                    ok={exposedPaths === 0}
                    warn={false}
                />
            </div>
        </div>
    </Tooltip>
);

export default AppSecSurfaceTooltip;
