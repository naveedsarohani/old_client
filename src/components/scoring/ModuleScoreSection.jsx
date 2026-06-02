import ModuleScoreCard from './ModuleScoreCard';
import ModuleScoreTrendCard from './ModuleScoreTrendCard';

// ─────────────────────────────────────────────────────────────────────────────
// Two-column composition used at the top of every module page.
//
// Left  → ModuleScoreCard      (radial gauge + tier badge + severity legend)
// Right → ModuleScoreTrendCard (area chart + delta pill, or empty/initial state)
//
// On mobile both stack into a single column. Both cards share matching
// height via h-full so they always align flush at the top and bottom.
// ─────────────────────────────────────────────────────────────────────────────

const ModuleScoreSection = ({
    // Score card props
    id,
    title         = 'Risk Score',
    subtitle,
    infoText,
    score,
    tier,
    hasScore,
    unavailableMessage,
    scoreCardStyle,
    scoreCardOnMouseMove,
    scoreCardOnMouseLeave,

    // Trend card props
    trendTitle    = 'Risk Trend',
    trendSubtitle = 'Score history & movement',
    historyRecords,

    // Shared
    isLoading,

    className = '',
}) => (
    <div className={`grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6 ${className}`}>
        <ModuleScoreCard
            id={id}
            title={title}
            subtitle={subtitle}
            infoText={infoText}
            isLoading={isLoading}
            score={score}
            tier={tier}
            hasScore={hasScore}
            unavailableMessage={unavailableMessage}
            style={scoreCardStyle}
            onMouseMove={scoreCardOnMouseMove}
            onMouseLeave={scoreCardOnMouseLeave}
        />
        <ModuleScoreTrendCard
            title={trendTitle}
            subtitle={trendSubtitle}
            isLoading={isLoading}
            historyRecords={historyRecords}
        />
    </div>
);

export default ModuleScoreSection;
