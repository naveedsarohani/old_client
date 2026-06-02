import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { fetchTakedownCase } from '../features/takedownSlice';
import { isCaseTerminal } from '../utils/takedown';

// Polls a takedown case every 15s while it remains non-terminal.
// Stops automatically once status reaches resolved/rejected/expired/closed.
//
// TODO: replace with a Laravel Echo subscription to the private channel
// `company.{company_id}.takedown.{case_id}` once Echo + Pusher are wired
// in the client and the `Broadcast::channel(...)` rule is added on the
// backend. See server/TAKEDOWN_INTEGRATION.md §11.
const POLL_INTERVAL_MS = 15_000;

const useTakedownCasePolling = (caseId, status) => {
    const dispatch = useDispatch();

    useEffect(() => {
        if (!caseId) return;
        if (isCaseTerminal(status)) return;

        const id = setInterval(() => {
            dispatch(fetchTakedownCase({ caseId, force: true }));
        }, POLL_INTERVAL_MS);

        return () => clearInterval(id);
    }, [dispatch, caseId, status]);
};

export default useTakedownCasePolling;
