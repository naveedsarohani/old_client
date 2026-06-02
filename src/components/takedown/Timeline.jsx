// Append-only audit-log view for a single takedown case.
const ACTOR_TONE = {
    user:     'bg-primary-secondary text-primary',
    system:   'bg-info-secondary text-info',
    provider: 'bg-medium-secondary text-medium',
    webhook:  'bg-high-secondary text-high',
};

const Timeline = ({ events = [] }) => {
    if (!events.length) {
        return <div className="text-[12px] text-info">No events yet.</div>;
    }
    return (
        <ol className="space-y-3">
            {events.map((e, i) => (
                <li key={i} className="border-l-2 border-gray-200 pl-3">
                    <div className="flex items-center gap-2">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${ACTOR_TONE[e.actor_kind] || ACTOR_TONE.system}`}>
                            {e.actor_kind}
                        </span>
                        <span className="font-medium text-[12px] text-gray-800">{e.event_type}</span>
                    </div>
                    <div className="text-[11px] text-info">
                        {new Date(e.occurred_at).toLocaleString()}
                        {e.actor_label && <> · {e.actor_label}</>}
                    </div>
                </li>
            ))}
        </ol>
    );
};

export default Timeline;
