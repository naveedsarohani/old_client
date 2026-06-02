export default class String {
    static cap(str) {
        if (typeof str !== 'string') return '';
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    static capEach(str) {
        if (typeof str !== 'string') return '';
        return str.split(' ').map(String.cap).join(' ');
    }

    static identifiers(str, length = 2) {
        if (typeof str !== 'string') return '';
        return str.split(' ').map(String.cap).map(w=>w.charAt(0)).join('');
    }
}