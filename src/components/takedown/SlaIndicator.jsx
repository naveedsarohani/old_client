import { slaState } from '../../utils/takedown';

// Compact SLA dot used in the cases table. Colour key:
//   ok      — green dot
//   warn    — yellow dot (less than 6h to due)
//   breached— red dot + label
//   null    — em dash (no SLA set)
const SlaIndicator = ({ slaAt }) => {
    const state = slaState(slaAt);
    if (state === null) return <span className="text-info">—</span>;
    if (state === 'ok') return <span className="text-success">●</span>;
    if (state === 'warn') return <span className="text-medium">●</span>;
    return (
        <span className="text-critical font-medium inline-flex items-center gap-1">
            <span>●</span> breached
        </span>
    );
};

export default SlaIndicator;
