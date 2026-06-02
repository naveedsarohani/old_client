import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ChevronRight, ChevronLeft, ExternalLink, Sparkles, KeyRound,
  Check, Loader2, ShieldCheck, X, RefreshCw,
} from 'lucide-react';
import { connectCloud, startCloudScan, getCloudScan } from '../../../features/cloudSlice';
import { CONFIG, sleep, getMockScanData, isAuthError } from '../cloudConstants';
import { Btn, Field, CopyField, SetupSection } from './CloudPrimitives';

/* ------------------------------------------------------------------ */
/*  MethodCard                                                        */
/* ------------------------------------------------------------------ */
const MethodCard = ({ selected, onClick, icon: Icon, title, badge, description }) => (
  <button onClick={onClick} className={`w-full text-left p-5 rounded-lg border transition ${selected ? "bg-[#EDEDFD]/50 border-primary ring-1 ring-[#A5A6D0]" : "bg-white border-gray-200 hover:border-gray-300"}`}>
    <div className="flex items-start gap-4">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${selected ? "bg-[#EDEDFD] text-primary" : "bg-gray-100 text-gray-500"}`}>
        <Icon size={18} />
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-1">
          <div className="text-base font-semibold text-guardian-navy">{title}</div>
          {badge && <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border ${selected ? 'bg-[#EDEDFD] text-primary border-[#A5A6D0]' : 'bg-gray-100 text-gray-600 border-gray-200'}`}>{badge}</span>}
        </div>
        <div className="text-sm text-gray-600 leading-relaxed">{description}</div>
      </div>
      <div className={`w-5 h-5 rounded-full border-2 mt-0.5 shrink-0 ${selected ? "border-primary bg-primary" : "border-gray-300"} flex items-center justify-center`}>
        {selected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
      </div>
    </div>
  </button>
);

/* ------------------------------------------------------------------ */
/*  SetupStep                                                         */
/* ------------------------------------------------------------------ */
const SetupStep = ({ provider, method, creds, setCreds, onBack, onContinue }) => {
  const updateCred = (k, v) => setCreds(c => ({ ...c, [k]: v }));
  const externalId = useMemo(() => {
    let id = "gg-"; const c = "abcdefghijklmnopqrstuvwxyz0123456789";
    for (let i = 0; i < 20; i++) id += c[Math.floor(Math.random() * c.length)];
    return id;
  }, []);

  useEffect(() => {
    if (provider === "aws" && method === "automated" && !creds.external_id) {
      updateCred("external_id", externalId);
    }
  }, []); // eslint-disable-line

  let canContinue = false;
  if (provider === "aws" && method === "automated") canContinue = creds.role_arn?.startsWith("arn:aws:iam::");
  else if (provider === "aws" && method === "manual") canContinue = creds.aws_access_key_id && creds.aws_secret_access_key;
  else if (provider === "azure" && method === "automated") canContinue = creds.tenant_id?.length >= 32;
  else if (provider === "azure" && method === "manual") canContinue = creds.tenant_id && creds.client_id && creds.client_secret;

  return (
    <div>
      <h2 className="text-[20px] text-guardian-navy mb-1 font-bold">
        {provider === "aws" ? "AWS" : "Azure"} — {method === "automated" ? "guided setup" : "manual credentials"}
      </h2>

      {provider === "aws" && method === "automated" && (
        <>
          <p className="text-sm text-gray-500 mb-5">Click Launch to open AWS Console. Review the stack and click Create — takes about 60 seconds.</p>
          <SetupSection number={1} title="Launch the CloudFormation stack">
            <CopyField label="Your unique ExternalId — keep this secret" value={creds.external_id || externalId} />
            <a
              href={`https://console.aws.amazon.com/cloudformation/home#/stacks/quickcreate?templateURL=${encodeURIComponent(CONFIG.AWS_CFN_TEMPLATE_URL)}&stackName=GuardianGazeScanRole&param_ExternalId=${creds.external_id || externalId}&param_AuthorisedARN=${encodeURIComponent(CONFIG.AWS_TRUSTED_PRINCIPAL)}`}
              target="_blank" rel="noreferrer"
              className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-md hover:bg-[#40407B] transition"
            >
              <ExternalLink size={14} /> Launch CloudFormation Stack
            </a>
            <div className="text-xs text-gray-500 mt-2">Opens AWS Console with template, ExternalId, and our trusted principal pre-filled.</div>
          </SetupSection>

          <SetupSection number={2} title="Paste the Role ARN from CloudFormation Outputs">
            <Field
              label="Role ARN"
              value={creds.role_arn || ""}
              onChange={v => updateCred("role_arn", v)}
              placeholder="arn:aws:iam::123456789012:role/GuardianGazeScanRole"
              mono
              hint="Stack page → Outputs tab → copy the value of the Role ARN from Outputs."
            />
          </SetupSection>
        </>
      )}

      {provider === "aws" && method === "manual" && (
        <>
          <p className="text-sm text-gray-500 mb-5">Create an IAM user in your account with the policies below, then paste the access key.</p>
          <SetupSection number={1} title="Required IAM policies — attach all four to the user">
            <div className="space-y-2">
              {[
                { n: "SecurityAudit", t: "AWS managed" },
                { n: "ViewOnlyAccess", t: "AWS managed" },
              ].map(p => (
                <div key={p.n} className="flex items-center justify-between px-3 py-2 bg-white border border-gray-200 rounded">
                  <code className="font-mono text-xs text-gray-700">{p.n}</code>
                  <span className="font-mono text-[10px] text-gray-500 uppercase tracking-wider">{p.t}</span>
                </div>
              ))}
            </div>
          </SetupSection>

          <SetupSection number={2} title="Paste the access key">
            <div className="space-y-3">
              <Field label="AWS Access Key ID" value={creds.aws_access_key_id || ""} onChange={v => updateCred("aws_access_key_id", v)} placeholder="AKIA…" mono />
              <Field label="AWS Secret Access Key" value={creds.aws_secret_access_key || ""} onChange={v => updateCred("aws_secret_access_key", v)} placeholder="••••••••••••••••••••••••" type="password" mono />
            </div>
          </SetupSection>
        </>
      )}

      {provider === "azure" && method === "automated" && (
        <>
          <p className="text-sm text-gray-500 mb-5">A tenant administrator grants our app access. Then assign two roles in your subscription.</p>
          <SetupSection number={1} title="Grant admin consent">
            <a
              href={`https://login.microsoftonline.com/organizations/adminconsent?client_id=${CONFIG.AZURE_APP_CLIENT_ID}&redirect_uri=${encodeURIComponent(CONFIG.AZURE_REDIRECT_URI)}`}
              target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-md hover:bg-[#40407B] transition"
            >
              <ExternalLink size={14} /> Open admin consent URL
            </a>
            <div className="text-xs text-gray-500 mt-2">A tenant admin must approve. Other users will see &quot;needs admin approval&quot;.</div>
          </SetupSection>

          <SetupSection number={2} title="Assign roles to GuardianGaze in your subscription">
            <div className="space-y-2 mb-3">
              {[
                { n: "Reader", s: "Subscription scope · built-in" },
                { n: "Security Reader", s: "Subscription scope · built-in" },
              ].map(r => (
                <div key={r.n} className="flex items-center justify-between px-3 py-2 bg-white border border-gray-200 rounded">
                  <code className="font-mono text-xs text-gray-700">{r.n}</code>
                  <span className="font-mono text-[10px] text-gray-500 uppercase tracking-wider">{r.s}</span>
                </div>
              ))}
            </div>
            <div className="text-xs text-gray-500">Portal → Subscriptions → your sub → Access control (IAM) → + Add → Add role assignment → search &quot;GuardianGaze&quot;.</div>
          </SetupSection>

          <SetupSection number={3} title="Paste your tenant ID">
            <Field
              label="Azure Tenant ID"
              value={creds.tenant_id || ""}
              onChange={v => updateCred("tenant_id", v)}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              mono
              hint="Portal → Microsoft Entra ID → Overview → Tenant ID."
            />
          </SetupSection>
        </>
      )}

      {provider === "azure" && method === "manual" && (
        <>
          <p className="text-sm text-gray-500 mb-5">Create an App Registration in your tenant, generate a client secret, assign Reader + Security Reader roles to its service principal.</p>
          <SetupSection number={1} title="Service principal credentials">
            <div className="space-y-3">
              <Field label="Tenant ID" value={creds.tenant_id || ""} onChange={v => updateCred("tenant_id", v)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" mono hint="Portal → Microsoft Entra ID → Overview." />
              <Field label="Client ID (Application ID)" value={creds.client_id || ""} onChange={v => updateCred("client_id", v)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" mono hint="App Registration → Overview → Application (client) ID." />
              <Field label="Client Secret" value={creds.client_secret || ""} onChange={v => updateCred("client_secret", v)} placeholder="••••••••••" type="password" mono hint="App Registration → Certificates & secrets → copy the Value column (not Secret ID)." />
            </div>
          </SetupSection>

          <SetupSection number={2} title="Required role assignments">
            <div className="space-y-2 mb-3">
              {["Reader", "Security Reader"].map(r => (
                <div key={r} className="flex items-center justify-between px-3 py-2 bg-white border border-gray-200 rounded">
                  <code className="font-mono text-xs text-gray-700">{r}</code>
                  <span className="font-mono text-[10px] text-gray-500 uppercase tracking-wider">Subscription scope</span>
                </div>
              ))}
            </div>
            <div className="text-xs text-gray-500">Portal → Subscriptions → IAM → Add role assignment → assign these to your service principal.</div>
          </SetupSection>
        </>
      )}

      <div className="flex justify-between mt-6">
        <Btn variant="ghost" onClick={onBack}><ChevronLeft size={14} /> Back</Btn>
        <Btn variant="primary" onClick={onContinue} disabled={!canContinue}>Verify connection <ChevronRight size={14} /></Btn>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  CloudOnboardingForm                                               */
/* ------------------------------------------------------------------ */
const CloudOnboardingForm = ({ provider, companyId, onComplete, onCancel }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [method, setMethod] = useState("automated");
  const [creds, setCreds] = useState({});
  const [connectionId, setConnectionId] = useState(null);
  const [testStatus, setTestStatus] = useState(null);
  const [testMsg, setTestMsg] = useState("");
  const [scanStatus, setScanStatus] = useState(null);
  const [scanProgress, setScanProgress] = useState({ phase: "", elapsed: 0 });
  const [scanError, setScanError] = useState(null);
  const pollRef = useRef(null);

  const providerLabel = provider === "aws" ? "Amazon Web Services" : "Microsoft Azure";

  useEffect(() => {
    if (scanStatus !== "running") return;
    const start = Date.now();
    const id = setInterval(() => {
      setScanProgress(p => ({ ...p, elapsed: Math.floor((Date.now() - start) / 1000) }));
    }, 1000);
    return () => clearInterval(id);
  }, [scanStatus]);

  useEffect(() => () => { if (pollRef.current) clearTimeout(pollRef.current); }, []);

  const onTest = async () => {
    setTestStatus("testing");
    setTestMsg("");

    if (CONFIG.USE_MOCK) {
      await sleep(900);
      setTestStatus("ok");
      setTestMsg("Mock connection accepted.");
      setConnectionId('mock_conn_id');
      return;
    }

    const payload = { provider, method, companyId, ...creds };
    const action = await dispatch(connectCloud(payload));

    if (connectCloud.fulfilled.match(action)) {
      setTestStatus("ok");
      setTestMsg("Credentials accepted.");
      setConnectionId(action.payload?.connection_id ?? null);
    } else {
      const errMsg = action.payload || "Could not verify credentials.";
      if (isAuthError(errMsg)) {
        toast.error("Session expired. Please log in again.", { id: 'auth-expired', duration: 4000 });
        setTimeout(() => navigate('/login'), 1500);
        return;
      }
      setTestStatus("error");
      setTestMsg(errMsg);
    }
  };

  const pollScan = useCallback((scanId) => {
    const phases = [
      "Authenticating with cloud provider…",
      "Enumerating subscriptions and regions…",
      "Scanning identity and access management…",
      "Evaluating storage and database services…",
      "Checking network security configurations…",
      "Running compliance benchmark (CIS)…",
      "Aggregating findings…",
    ];
    let phaseIdx = 0;
    const phaseTimer = setInterval(() => {
      phaseIdx = Math.min(phaseIdx + 1, phases.length - 1);
      setScanProgress(p => ({ ...p, phase: phases[phaseIdx] }));
    }, 18000);

    const doPoll = async () => {
      const action = await dispatch(getCloudScan(scanId));

      if (getCloudScan.rejected.match(action)) {
        const errMsg = action.payload || '';
        if (isAuthError(errMsg)) {
          clearInterval(phaseTimer);
          toast.error("Session expired. Please log in again.", { id: 'auth-expired', duration: 4000 });
          setTimeout(() => navigate('/login'), 1500);
          return;
        }
        pollRef.current = setTimeout(doPoll, CONFIG.POLL_INTERVAL_MS);
        return;
      }

      const scanData = action.payload;
      const status = scanData?.status;

      if (status === 'completed') {
        clearInterval(phaseTimer);
        setScanStatus("done");
        const finalAction = await dispatch(getCloudScan(scanId));
        const finalData = getCloudScan.fulfilled.match(finalAction) ? finalAction.payload : scanData;
        onComplete({ provider, data: finalData });
        return;
      }

      if (status === 'failed') {
        clearInterval(phaseTimer);
        setScanStatus("error");
        setScanError(scanData?.error || "Scan failed. Please check your credentials and try again.");
        return;
      }

      pollRef.current = setTimeout(doPoll, CONFIG.POLL_INTERVAL_MS);
    };

    pollRef.current = setTimeout(doPoll, CONFIG.POLL_INTERVAL_MS);
  }, [dispatch, navigate, provider, onComplete]);

  const onRunScan = async () => {
    if (!connectionId) return;
    setScanStatus("running");
    setScanError(null);
    setScanProgress({ phase: "Authenticating with cloud provider…", elapsed: 0 });

    if (CONFIG.USE_MOCK) {
      await sleep(1500);
      setScanStatus("done");
      onComplete({ provider, data: getMockScanData() });
      return;
    }

    const action = await dispatch(startCloudScan({ connectionId, refresh: true }));

    if (startCloudScan.rejected.match(action)) {
      const errMsg = action.payload || "Failed to start scan.";
      if (isAuthError(errMsg)) {
        toast.error("Session expired. Please log in again.", { id: 'auth-expired', duration: 4000 });
        setTimeout(() => navigate('/login'), 1500);
        return;
      }
      setScanStatus("error");
      setScanError(errMsg);
      return;
    }

    pollScan(action.payload?.scan_id);
  };

  const StepperBar = () => {
    const steps = ["Method", "Setup", "Verify", "Audit"];
    return (
      <div className="flex items-center mb-8">
        {steps.map((label, i) => (
          <React.Fragment key={i}>
            <div className="flex items-center gap-2.5">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-semibold transition ${step > i ? "bg-emerald-500 text-white" :
                step === i ? "bg-primary text-white ring-4 ring-gray-100" :
                  "bg-gray-100 text-gray-400 border border-gray-200"
                }`}>
                {step > i ? <Check size={13} strokeWidth={3} /> : i + 1}
              </div>
              <span className={`text-xs font-medium ${step >= i ? "text-guardian-navy" : "text-gray-400"}`}>{label}</span>
            </div>
            {i < steps.length - 1 && (
              <div className={`flex-1 h-px mx-3 ${step > i ? "bg-emerald-500" : "bg-slate-200"}`} />
            )}
          </React.Fragment>
        ))}
      </div>
    );
  };

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-[28px] text-guardian-navy mb-1 font-bold">Connect {providerLabel}</h1>
      <div className="text-sm text-gray-500 mb-8">Grant read-only access in 4 steps. Everything is reversible from your cloud console.</div>

      <div className="bg-white border border-gray-200 rounded-xl p-8 max-w-3xl mx-auto">
        <StepperBar />

        {step === 0 && (
          <div className="space-y-3">
            <h2 className="text-[20px] text-guardian-navy leading-tight mb-1 font-bold">Choose how to connect</h2>
            <p className="text-sm text-gray-500 mb-5">We recommend the automated flow — no long-lived secrets to manage.</p>
            <MethodCard
              selected={method === "automated"}
              onClick={() => setMethod("automated")}
              icon={Sparkles}
              title={provider === "aws" ? "Automated · Cross-account role" : "Automated · Admin consent"}
              badge="Recommended"
              description={
                provider === "aws"
                  ? "One-click CloudFormation creates a read-only IAM role trusted by GuardianGaze. We assume it at scan time. No keys stored."
                  : "Your tenant admin grants our multi-tenant Azure AD app read access. We authenticate with our own credentials, scoped to your tenant."
              }
            />
            <MethodCard
              selected={method === "manual"}
              onClick={() => setMethod("manual")}
              icon={KeyRound}
              title={provider === "aws" ? "Manual · Access keys" : "Manual · Service principal"}
              badge="Quick"
              description={
                provider === "aws"
                  ? "Paste an existing IAM user's access key and secret. Faster setup, but you'll need to rotate keys yourself."
                  : "Paste tenant ID, client ID, and a client secret from a service principal you've already created."
              }
            />
            <div className="flex justify-end pt-4">
              <Btn variant="primary" onClick={() => setStep(1)}>Continue <ChevronRight size={14} /></Btn>
            </div>
          </div>
        )}

        {step === 1 && (
          <SetupStep
            provider={provider}
            method={method}
            creds={creds}
            setCreds={setCreds}
            onBack={() => setStep(0)}
            onContinue={() => setStep(2)}
          />
        )}

        {step === 2 && (
          <div>
            <h2 className="text-[20px] text-guardian-navy mb-1 font-bold">Verify connection</h2>
            <p className="text-sm text-gray-500 mb-5">We'll save your credentials securely and confirm they're valid before running a full scan.</p>

            <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 text-center mb-5">
              {testStatus === null && (
                <>
                  <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-white border border-gray-200 flex items-center justify-center">
                    <ShieldCheck size={20} className="text-gray-400" />
                  </div>
                  <div className="text-[18px] text-guardian-navy mb-1 font-bold">Ready to verify</div>
                  <div className="text-xs text-gray-500 mb-4">Credentials are encrypted server-side and never stored in plaintext.</div>
                  <Btn variant="primary" onClick={onTest}>Test connection</Btn>
                </>
              )}
              {testStatus === "testing" && (
                <>
                  <Loader2 size={28} className="text-primary animate-spin mx-auto mb-3" />
                  <div className="text-[18px] text-guardian-navy mb-1 font-bold">Validating…</div>
                  <div className="font-mono text-[11px] text-gray-500">Saving connection securely</div>
                </>
              )}
              {testStatus === "ok" && (
                <>
                  <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-emerald-100 flex items-center justify-center">
                    <Check size={22} className="text-emerald-600" strokeWidth={3} />
                  </div>
                  <div className="text-[18px] text-guardian-navy mb-1 font-bold">Connected</div>
                  <div className="text-sm text-gray-600">{testMsg}</div>
                </>
              )}
              {testStatus === "error" && (
                <>
                  <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-red-100 flex items-center justify-center">
                    <X size={22} className="text-red-600" strokeWidth={3} />
                  </div>
                  <div className="text-[18px] text-guardian-navy mb-1 font-bold">Could not verify</div>
                  <div className="text-sm text-red-700 mb-3">{testMsg}</div>
                  <Btn variant="secondary" onClick={onTest}><RefreshCw size={13} /> Try again</Btn>
                </>
              )}
            </div>

            <div className="flex justify-between">
              <Btn variant="ghost" onClick={() => { setStep(1); setTestStatus(null); setConnectionId(null); }}><ChevronLeft size={14} /> Back</Btn>
              <Btn variant="primary" onClick={() => setStep(3)} disabled={testStatus !== "ok"}>
                Continue to scan <ChevronRight size={14} />
              </Btn>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="text-center py-8">
            {scanStatus === null && (
              <>
                <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary to-guardian-navy flex items-center justify-center shadow-lg">
                  <Sparkles size={24} className="text-white" strokeWidth={2.5} />
                </div>
                <h2 className="text-[26px] text-guardian-navy mb-2 font-bold">All set</h2>
                <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
                  We'll scan your cloud environment thoroughly. Typical scans take 90 seconds to 5 minutes — large environments may take longer.
                </p>
                <Btn variant="primary" size="lg" onClick={onRunScan}>
                  Start audit <ChevronRight size={16} />
                </Btn>
              </>
            )}
            {scanStatus === "running" && (
              <div className="py-4">
                <Loader2 size={32} className="text-primary animate-spin mx-auto mb-4" />
                <div className="text-[22px] text-guardian-navy mb-1 font-bold">Auditing your {provider?.toUpperCase() ?? 'cloud'}…</div>
                <div className="font-mono text-[11px] text-gray-500 mb-1">{scanProgress.phase}</div>
                <div className="font-mono text-[11px] text-gray-400">{scanProgress.elapsed}s elapsed</div>
                <div className="mt-6 max-w-sm mx-auto">
                  <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-primary to-[#40407B] transition-all" style={{ width: `${Math.min(95, scanProgress.elapsed * 0.5)}%` }} />
                  </div>
                  <div className="text-xs text-gray-400 mt-3">Stay on this page — we'll take you to the dashboard automatically.</div>
                </div>
              </div>
            )}
            {scanStatus === "error" && (
              <div className="py-4">
                <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-red-100 flex items-center justify-center">
                  <X size={24} className="text-red-600" strokeWidth={2.5} />
                </div>
                <h2 className="text-[22px] text-guardian-navy mb-2 font-bold">Scan failed</h2>
                <p className="text-sm text-red-700 max-w-md mx-auto mb-6">{scanError}</p>
                <Btn variant="secondary" onClick={() => { setScanStatus(null); setScanError(null); }}>
                  <RefreshCw size={13} /> Try again
                </Btn>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CloudOnboardingForm;
