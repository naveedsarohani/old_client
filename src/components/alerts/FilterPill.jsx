// =====================================================================
//  FilterPill — toggleable severity filter, matches Issues page
// =====================================================================

import { SeverityLabel } from '../../lib/AlertingEnums';
import { severityPillClasses } from '../../lib/format';

export default function FilterPill({ severity, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={severityPillClasses(severity, active)}
      style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
    >
      {SeverityLabel[severity] ?? severity}
    </button>
  );
}
