// Per-target evidence summary card grid.
// Shows live/dead status + evidence-captured count for each target URL.
const EvidencePanel = ({ targets = [] }) => {
    if (!targets.length) return null;
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {targets.map((t) => (
                <div key={t.id} className="bg-white border border-gray-200 rounded-lg p-4 space-y-2">
                    <div className="text-[11px] text-info font-mono break-all">{t.url}</div>
                    <div className="text-[13px] text-gray-700 space-y-1">
                        <div>Evidence captured: <strong>{t.evidence_count ?? 0}</strong></div>
                        <div>
                            Live status:{' '}
                            <span className={t.is_live ? 'text-critical font-medium' : 'text-success font-medium'}>
                                {t.is_live ? 'still live' : 'verified dead'}
                            </span>
                        </div>
                        {(t.registrar || t.host_provider || t.cdn) && (
                            <div className="text-[11px] text-info">
                                {t.registrar && <>registrar: <span className="text-gray-600">{t.registrar}</span>{' · '}</>}
                                {t.host_provider && <>host: <span className="text-gray-600">{t.host_provider}</span>{' · '}</>}
                                {t.cdn && <>cdn: <span className="text-gray-600">{t.cdn}</span></>}
                            </div>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
};

export default EvidencePanel;
