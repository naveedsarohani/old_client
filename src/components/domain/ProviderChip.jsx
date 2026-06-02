const CAT_LABELS = { suite: 'Suite', sender_service: 'Sender' };

const ProviderChip = ({ providers }) => {
    return providers?.length > 0 ? providers?.map(provider => (
        <div className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 mb-1.5">
            <div>
                <div className="text-sm font-semibold text-gray-800">{provider?.provider}</div>
                <div className="text-xs text-gray-400 font-medium">{CAT_LABELS[provider?.category] ?? provider?.category?.replace(/_/g, ' ')}</div>
            </div>
        </div>
    )) : <p className="text-xs text-gray-400">None detected</p>
};

export default ProviderChip;