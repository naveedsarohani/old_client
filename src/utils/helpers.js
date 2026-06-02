export function getCookie(name) {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return null;
}

export function maskEmail(email) {
    const [localPart, domain] = email.split('@');
    return `${localPart.slice(0, 2)}${'*'.repeat(Math.max(localPart.length - 2, 3))}@${domain}`;
}

export function readError(payload) {
    if (!payload) return 'Something went wrong. Please try again';

    const errors = payload?.errors;
    if (errors) {
        const firstKey = Object.keys(errors)[0];
        if (firstKey) return errors[firstKey][0];
    }

    return payload?.data?.message || payload?.message || 'Something went wrong. Please try again';
}

export function ExtractAndFormatErrors(errors) {
    const formattedErrors = {};

    Object.keys(errors).forEach((field) => {
        const fieldErrors = errors[field];
        if (Array.isArray(fieldErrors) && fieldErrors.length > 0) {
            formattedErrors[field] = fieldErrors[0];
        } else {
            formattedErrors[field] = fieldErrors;
        }
    });

    return formattedErrors;
}

export function parseJSON(str) {
    try { return JSON.parse(str); } catch { return null; }
}

export function formatDate(iso) {
    if (!iso) return '—';

    const date = new Date(iso);

    if (isNaN(date.getTime())) {
        return iso;
    }

    return date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

export function hideScrollbar() {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = "unset"; };
}

export const formatDaysToYMD = (totalDays) => {
    if (!totalDays || totalDays <= 0) return "0 days";
    const years = Math.floor(totalDays / 365);
    const months = Math.floor((totalDays % 365) / 30);
    const days = Math.floor((totalDays % 365) % 30);

    let result = [];
    if (years > 0) result.push(`${years}y`);
    if (months > 0) result.push(`${months}m`);
    if (days > 0) result.push(`${days}d`);

    return result.join(' ');
};

export const calculateTotalBrandRisk = (state) => {
    let score = 0;

    const hasRegisteredFake = state.fakeDomains.some(d => d.status === 'registered');
    if (hasRegisteredFake) score += 15;

    const hasRegisteredTypo = state.impersonations.some(d => d.status === 'registered');
    if (hasRegisteredTypo) score += 15;

    const days = state.summary?.daysLeft;
    if (days !== null && days !== undefined) {
        if (days <= 30) score += 20;
        else if (days <= 60) score += 20;
        else if (days <= 90) score += 10;
    }

    if (state.darkWeb.length > 0) {
        score += 40;
    }

    state.brandRiskScore = Math.min(score, 100);
};

export const getMySQLTimestamp = () => {
    const now = new Date();
    return now.toISOString().slice(0, 19).replace('T', ' ');
};

export const scrollToTarget = (targetClass) => {
    const element = document.querySelector(`.${targetClass}`);
    if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        
        element.classList.add('highlight-card-active');
        setTimeout(() => {
            element.classList.remove('highlight-card-active');
        }, 2000);
    }
};