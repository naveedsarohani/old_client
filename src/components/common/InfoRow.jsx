const InfoRow = ({ label, value }) => (
    <div className="grid grid-cols-[130px_1fr] gap-[6px] text-[12px] py-1 border-b border-gray-50 last:border-0">
        <span className="text-gray-500">{label}:</span>
        <span className="text-gray-800 font-medium break-all">{value || '—'}</span>
    </div>
);

export default InfoRow