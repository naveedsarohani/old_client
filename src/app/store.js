import { configureStore } from "@reduxjs/toolkit";
import authReducer from '../features/authSlice';
import companyReducer from '../features/companySlice';
import brandReducer from '../features/brandSlice';
import domainReducer from '../features/domainSlice';
import webScanReducer from '../features/webScanSlice';
import adminReducer from '../features/adminSlice';
import networkReducer from '../features/networkSlice';
import complianceReducer from '../features/complianceSlice';
import cloudReducer from '../features/cloudSlice';
import aggregateReducer from '../features/aggregateSlice';
import portfolioReducer from '../features/portfolioSlice';
import assessmentReducer from '../features/assessmentSlice';
import scoringReducer from '../features/scoringSlice';
import benchmarkReducer from '../features/benchmarkSlice';
import mitreReducer from '../features/mitreSlice';
import alertsReducer from '../features/alertsSlice';
import integrationsReducer from '../features/integrationsSlice';
import takedownReducer from '../features/takedownSlice';
import issuesReducer from '../features/issuesSlice';
import licenseReducer from '../features/licenseSlice';
import profileReducer from '../features/profileSlice';

const store = configureStore({
    reducer: {
        auth: authReducer,
        company: companyReducer,
        brand: brandReducer,
        domain: domainReducer,
        webScan: webScanReducer,
        admin: adminReducer,
        network: networkReducer,
        compliance: complianceReducer,
        cloud: cloudReducer,
        aggregate: aggregateReducer,
        portfolio: portfolioReducer,
        assessment: assessmentReducer,
        scoring: scoringReducer,
        benchmark: benchmarkReducer,
        mitre: mitreReducer,
        alerts: alertsReducer,
        integrations: integrationsReducer,
        takedown: takedownReducer,
        issues: issuesReducer,
        license: licenseReducer,
        profile: profileReducer,
    },

    middleware: (getDefaultMiddleware) => getDefaultMiddleware({
        serializableCheck: false,
    }),
});

export default store;

