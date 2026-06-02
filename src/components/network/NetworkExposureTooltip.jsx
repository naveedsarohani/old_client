import Tooltip from "../common/ToolTip";
import { Activity, Wifi, Cpu, HardDrive } from "lucide-react";

const NetworkExposureTooltip = ({ targetId, exposureData = {} }) => {
    const metrics = [
        {
            icon: <Activity size={13} />,
            label: 'Live Hosts',
            value: exposureData.liveHosts ?? 0,
            desc: 'Reachable machines found on your public IP ranges',
        },
        {
            icon: <Wifi size={13} />,
            label: 'Open Ports',
            value: exposureData.openPorts ?? 0,
            desc: 'Network ports actively accepting external connections',
        },
        {
            icon: <Cpu size={13} />,
            label: 'Exposed Services',
            value: exposureData.exposedServices ?? 0,
            desc: 'Fingerprinted services running on those open ports',
        },
        {
            icon: <HardDrive size={13} />,
            label: 'Remote Admin Interfaces',
            value: exposureData.remoteAdminInterfaces ?? 0,
            desc: 'SSH, RDP, VNC, or web admin portals accessible from the internet',
        },
    ];

    return (
        <Tooltip targetId={targetId}>
            <div className="min-w-[260px] max-w-[320px]">
                <div className="mb-3 pb-2 border-b border-gray-100">
                    <span className="text-[12px] font-semibold text-gray-700">Attack Surface Overview</span>
                </div>
                <ul className="space-y-3">
                    {metrics.map((m, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                            <span className="text-primary mt-0.5">{m.icon}</span>
                            <div className="flex-1">
                                <div className="flex justify-between items-center">
                                    <span className="text-[11px] text-gray-600">{m.label}</span>
                                    <span className="text-[12px] font-bold text-gray-900">{m.value}</span>
                                </div>
                                <p className="text-[10px] text-gray-400 mt-0.5 m-0">{m.desc}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </Tooltip>
    );
};

export default NetworkExposureTooltip;
