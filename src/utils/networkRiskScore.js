export const calcNetworkRiskScore = (scanData) => {
    let score = 0;
    const breakdown = [];

    // Critical/High CVEs
    const criticalCves = (scanData?.cves || []).filter(c => c.severity?.toLowerCase() === 'critical').length;
    const highCves = (scanData?.cves || []).filter(c => c.severity?.toLowerCase() === 'high').length;

    if (criticalCves > 0) {
        score += Math.min(criticalCves * 20, 40);
        breakdown.push({ label: `${criticalCves} critical CVEs detected`, points: Math.min(criticalCves * 20, 40), level: 'Critical' });
    }
    if (highCves > 0) {
        score += Math.min(highCves * 10, 20);
        breakdown.push({ label: `${highCves} high severity CVEs detected`, points: Math.min(highCves * 10, 20), level: 'High' });
    }

    // Exposed Hosts with High-Risk Services
    const riskyHosts = (scanData?.exposedHosts || []).filter(h => (h.highRiskServices || 0) > 0).length;
    if (riskyHosts > 0) {
        score += Math.min(riskyHosts * 15, 30);
        breakdown.push({ label: `${riskyHosts} hosts with high-risk exposed services`, points: Math.min(riskyHosts * 15, 30), level: 'High' });
    }

    // Legacy/Risky Protocols
    const legacyProtos = (scanData?.legacyProtocols || []).length;
    if (legacyProtos > 0) {
        score += Math.min(legacyProtos * 5, 15);
        breakdown.push({ label: `${legacyProtos} risky or legacy protocols exposed`, points: Math.min(legacyProtos * 5, 15), level: 'Medium' });
    }

    // Outdated Services
    const outdatedServices = (scanData?.services || []).filter(s => s.outdated).length;
    if (outdatedServices > 0) {
        score += Math.min(outdatedServices * 3, 15);
        breakdown.push({ label: `${outdatedServices} outdated services`, points: Math.min(outdatedServices * 3, 15), level: 'Medium' });
    }

    const total = Math.min(score, 100);
    let riskLevel = 'Low';
    if (total > 75) riskLevel = 'Critical';
    else if (total > 50) riskLevel = 'High';
    else if (total > 25) riskLevel = 'Medium';

    return { score: total, riskLevel, breakdown };
};
