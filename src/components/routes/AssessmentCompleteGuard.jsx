import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { MODULE_NAMES } from '../../features/assessmentSlice';

/**
 * AssessmentCompleteGuard — Pass C / Task 3.
 *
 * Wrap routes that should only be reachable once a fresh assessment run
 * has every module in the `success` state for the active company's domains.
 *
 * Logic:
 *   • If no assessment session has been tracked yet (slice empty), the user
 *     reached this route via a previous successful run; let them through
 *     (their data is already on the dashboard via the 7-day cache).
 *   • If a session exists in the slice AND any module is `failed` or
 *     `running` for any tracked domain, redirect back to /company/assessment.
 *
 * Crucially we do NOT gate on the slice when it's empty — that would lock
 * users out of the dashboard on a fresh page load after they've already
 * scanned previously. The slice exists to enforce the "block dashboard
 * until current session is clean" contract, not to fabricate a new gate.
 */
const AssessmentCompleteGuard = () => {
    const domainProgress = useSelector((s) => s.assessment.domainProgress);

    // No active session tracked → no gating from this guard.
    if (!domainProgress || Object.keys(domainProgress).length === 0) {
        return <Outlet />;
    }

    const sessionUnclean = Object.values(domainProgress).some((dp) => {
        const mods = dp?.modules;
        if (!mods) return false;
        return MODULE_NAMES.some((n) => {
            const s = mods[n]?.status;
            return s === 'failed' || s === 'running';
        });
    });

    if (sessionUnclean) {
        return <Navigate to="/company/assessment" replace />;
    }

    return <Outlet />;
};

export default AssessmentCompleteGuard;
