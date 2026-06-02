import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import MainContent from '../components/app/MainContent';
import DashboardCard from '../components/common/DashboardCard';
import LoadingState from '../components/common/LoadingState';

import IntegrationCard from '../components/integrations/IntegrationCard';
import ConnectModal from '../components/integrations/ConnectModal';

import {
    fetchIntegrationCatalog, fetchCompanyIntegrations,
    selectCatalog, selectConnections, selectCatalogLoading, selectConnectionsLoading,
} from '../features/integrationsSlice';
import { IntegrationKey } from '../lib/AlertingEnums';

const font = { fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" };

// Canonical display order — ticketing first, messaging second, webhook last.
const DISPLAY_ORDER = [
    IntegrationKey.Jira,
    IntegrationKey.ServiceNow,
    IntegrationKey.PagerDuty,
    IntegrationKey.Slack,
    IntegrationKey.Teams,
    IntegrationKey.Webhook,
    IntegrationKey.Email,
];

export default function Integrations() {
    const dispatch           = useDispatch();
    const company            = useSelector((s) => s.company.company);
    const companyId          = company?.id;

    const catalog            = useSelector(selectCatalog);
    const connections        = useSelector(selectConnections);
    const catalogLoading     = useSelector(selectCatalogLoading);
    const connectionsLoading = useSelector(selectConnectionsLoading);

    const [modal, setModal] = useState({ open: false, integrationKey: null, connection: null });

    useEffect(() => {
        dispatch(fetchIntegrationCatalog());
        if (companyId) dispatch(fetchCompanyIntegrations(companyId));
    }, [dispatch, companyId]);

    // Map: integration key → connection row (if any)
    const connectionsByKey = useMemo(() => {
        const m = {};
        for (const c of connections) m[c.integration] = c;
        return m;
    }, [connections]);

    // Ordered list of [key, catalogEntry] pairs that exist in backend catalog
    const cards = useMemo(() => {
        return DISPLAY_ORDER
            .filter((k) => catalog[k])
            .map((k) => [k, catalog[k]]);
    }, [catalog]);

    const connectedCount = connections.length;
    const isLoading = catalogLoading || connectionsLoading;

    const openConnect = (integrationKey) =>
        setModal({ open: true, integrationKey, connection: null });

    const openEdit = (connection) =>
        setModal({ open: true, integrationKey: connection.integration, connection });

    const closeModal = () =>
        setModal({ open: false, integrationKey: null, connection: null });

    const afterSaved = () => {
        closeModal();
        if (companyId) dispatch(fetchCompanyIntegrations(companyId));
    };

    return (
        <MainContent title="Integrations" description="Connect ticketing and messaging tools for alert routing">
            {/* Modal */}
            <ConnectModal
                isOpen={modal.open}
                companyId={companyId}
                integrationKey={modal.integrationKey}
                catalogEntry={modal.integrationKey ? catalog[modal.integrationKey] : null}
                connection={modal.connection}
                onClose={closeModal}
                onSaved={afterSaved}
            />

            {/* ── Summary cards ── */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <DashboardCard title="Connected Integrations" infoText="Number of integrations currently active">
                    <div className="text-3xl font-bold text-primary mt-2">{connectedCount}</div>
                    <div className="text-xs text-gray-400 mt-1">of {cards.length} available</div>
                </DashboardCard>
                <DashboardCard title="Ticketing Tools" infoText="Integrations that create tickets (Jira, ServiceNow, PagerDuty)">
                    <div className="text-3xl font-bold text-primary mt-2">
                        {connections.filter((c) => ['jira','servicenow','pagerduty'].includes(c.integration)).length}
                    </div>
                </DashboardCard>
                <DashboardCard title="Messaging Tools" infoText="Integrations that send notifications (Slack, Teams, Webhook)">
                    <div className="text-3xl font-bold text-primary mt-2">
                        {connections.filter((c) => ['slack','teams','webhook','email'].includes(c.integration)).length}
                    </div>
                </DashboardCard>
            </div>

            {/* ── Info banner ── */}
            <div className="mb-4 px-4 py-3 bg-primary-secondary border border-primary/20 rounded-xl text-xs text-primary" style={font}>
                Credentials are encrypted at rest and never returned in API responses. Leave credential fields blank when editing to keep the existing value.
            </div>

            {/* ── Integration cards grid ── */}
            <div className="bp-card">
                {isLoading && <LoadingState minHeight="200px" />}

                {!isLoading && cards.length === 0 && (
                    <p className="text-sm text-gray-400 text-center py-8" style={font}>
                        No integrations available. Check the catalog API.
                    </p>
                )}

                {!isLoading && cards.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {cards.map(([key, entry]) => (
                            <IntegrationCard
                                key={key}
                                integrationKey={key}
                                catalogEntry={entry}
                                connection={connectionsByKey[key] ?? null}
                                onConnect={openConnect}
                                onEdit={openEdit}
                            />
                        ))}
                    </div>
                )}
            </div>
        </MainContent>
    );
}
