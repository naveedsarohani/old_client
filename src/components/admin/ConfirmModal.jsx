import { AlertTriangle, X } from 'lucide-react';
import Modal from '../common/Modal';

/**
 * ConfirmModal
 *
 * Reusable confirmation dialog for destructive admin actions.
 * Uses existing Modal.jsx as the base layer.
 *
 * Props
 * ─────
 * isOpen      {boolean}
 * onClose     {func}
 * onConfirm   {func}     — called when "Confirm" is clicked
 * title       {string}   — modal heading
 * message     {string}   — body explanation
 * confirmLabel{string}   — confirm button label (default: 'Delete')
 * danger      {boolean}  — true = red confirm button (default: true)
 * loading     {boolean}  — shows spinner on confirm button
 */
const ConfirmModal = ({
    isOpen,
    onClose,
    onConfirm,
    title = 'Confirm Action',
    message = 'Are you sure you want to proceed? This action cannot be undone.',
    confirmLabel = 'Delete',
    danger = true,
    loading = false,
}) => {
    if (!isOpen) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose}>
            <div className="flex flex-col gap-4">
                {/* Icon + title */}
                <div className="flex items-start gap-3">
                    <span className={`flex items-center justify-center w-10 h-10 rounded-full shrink-0 ${danger ? 'bg-critical-secondary' : 'bg-medium-secondary'}`}>
                        <AlertTriangle size={20} className={danger ? 'text-critical' : 'text-medium'} />
                    </span>
                    <div>
                        <h3 className="text-base font-bold text-guardian-navy leading-tight">{title}</h3>
                        <p className="text-sm text-info mt-1 leading-relaxed">{message}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="ml-auto shrink-0 p-1 rounded-lg hover:bg-gray-100 transition-colors"
                        aria-label="Close"
                    >
                        <X size={16} className="text-gray-400" />
                    </button>
                </div>

                {/* Divider */}
                <div className="border-t border-gray-100" />

                {/* Actions */}
                <div className="flex justify-end gap-2">
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={loading}
                        className={`px-4 py-2 rounded-lg text-sm font-bold text-white transition-colors disabled:opacity-60 flex items-center gap-2
                            ${danger ? 'bg-critical hover:bg-critical/90' : 'bg-medium hover:bg-medium/90'}`}
                    >
                        {loading && (
                            <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                        )}
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </Modal>
    );
};

export default ConfirmModal;
