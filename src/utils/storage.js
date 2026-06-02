import { parseJSON } from "./helpers";

export const setStorageItem = (key, value) => {
    try {
        const stringValue = JSON.stringify(value);
        localStorage.setItem(key, stringValue);
    } catch { }
};

export const getStorageItem = (key) => {
    return parseJSON(localStorage.getItem(key));
};

export const removeStorageItem = (...key) => {
    try {
        key.forEach(k => localStorage.removeItem(k));
    } catch { }
};