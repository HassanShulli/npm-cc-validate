export interface ValidationResult {
    cardNumber: string;
    cardType: string;
    isValid: boolean;
    message: string;
}

export function isValid(cardNumber: string): ValidationResult {
    const result: ValidationResult = {
        cardNumber: '',
        cardType: 'Unknown',
        isValid: false,
        message: ''
    };

    if (typeof cardNumber !== 'string') {
        result.message = 'input is not of type string';
        return result;
    }

    cardNumber = cardNumber.replace(/\s/g, '');

    // All-zero inputs pass the Luhn algorithm mathematically — reject explicitly
    if (parseInt(cardNumber, 10) === 0) {
        result.message = 'An input of all zeroes is not a valid credit card number';
        return result;
    }

    result.cardNumber = cardNumber.replace(/(\d{4}(?!\s))/g, '$1 ');

    const length = cardNumber.length;
    const firstDigit  = parseInt(cardNumber.substring(0, 1), 10);
    const twoDigits   = parseInt(cardNumber.substring(0, 2), 10);
    const threeDigits = parseInt(cardNumber.substring(0, 3), 10);
    const fourDigits  = parseInt(cardNumber.substring(0, 4), 10);
    const sixDigits   = parseInt(cardNumber.substring(0, 6), 10);

    if ((twoDigits === 34 || twoDigits === 37) && length === 15) {
        result.cardType = 'American Express';
    } else if (firstDigit === 4 && length >= 16 && length <= 19) {
        result.cardType = 'Visa';
    } else if ((twoDigits >= 51 && twoDigits <= 55) || (twoDigits >= 22 && twoDigits <= 27)) {
        if (length === 16) result.cardType = 'MasterCard';
    } else if (
        (sixDigits >= 622126 && sixDigits <= 622925) ||
        fourDigits === 6011 ||
        (threeDigits >= 644 && threeDigits <= 649) ||
        twoDigits === 65
    ) {
        if (length >= 16 && length <= 19) result.cardType = 'Discover';
    } else if (fourDigits >= 3528 && fourDigits <= 3589) {
        if (length >= 16 && length <= 19) result.cardType = 'JCB';
    } else if (
        fourDigits === 5018 || fourDigits === 5020 || fourDigits === 5038 ||
        fourDigits === 5893 || fourDigits === 6304 || fourDigits === 6759 ||
        fourDigits === 6761 || fourDigits === 6762 || fourDigits === 6763
    ) {
        if (length >= 16 && length <= 19) result.cardType = 'Maestro';
    } else if (
        (sixDigits >= 300000 && sixDigits <= 305999) ||
        (sixDigits >= 309500 && sixDigits <= 309599) ||
        (sixDigits >= 360000 && sixDigits <= 369999) ||
        (sixDigits >= 380000 && sixDigits <= 399999)
    ) {
        result.cardType = 'Diners Club';
    }

    if (length < 13 || length > 19) {
        result.message = 'credit card number entered is not valid';
        return result;
    }

    let sum = 0;
    let toggle = false;

    for (let i = length - 1; i >= 0; i--) {
        const digit = parseInt(cardNumber.charAt(i), 10);
        if (toggle) {
            const doubled = digit * 2;
            sum += doubled > 9 ? (doubled % 10) + Math.floor(doubled / 10) : doubled;
        } else {
            sum += digit;
        }
        toggle = !toggle;
    }

    result.isValid = sum % 10 === 0;
    result.message = result.isValid
        ? 'credit card number entered is valid'
        : 'credit card number entered is not valid';

    return result;
}

export interface CardValidation extends ValidationResult {
    digits: string;
}

interface CardRule {
    type: string;
    prefixes: number[][]; // inclusive [from, to] pairs, both ends with the same digit count
    lengths: number[];
    groups: number[];
}

const FOURS = [4, 4, 4, 4, 3];
const LONG = [16, 17, 18, 19];

// Order matters: 622126-622925 is Discover and has to be tested before UnionPay (62)
const CARD_RULES: CardRule[] = [
    { type: 'American Express', prefixes: [[34, 34], [37, 37]], lengths: [15], groups: [4, 6, 5] },
    { type: 'Visa', prefixes: [[4, 4]], lengths: [13, 16, 19], groups: FOURS },
    { type: 'MasterCard', prefixes: [[51, 55], [2221, 2720]], lengths: [16], groups: FOURS },
    { type: 'Discover', prefixes: [[6011, 6011], [622126, 622925], [644, 649], [65, 65]], lengths: LONG, groups: FOURS },
    { type: 'JCB', prefixes: [[3528, 3589]], lengths: LONG, groups: FOURS },
    {
        type: 'Maestro',
        prefixes: [[5018, 5018], [5020, 5020], [5038, 5038], [5893, 5893], [6304, 6304], [6759, 6759], [6761, 6763]],
        lengths: [12, 13, 14, 15, 16, 17, 18, 19],
        groups: FOURS
    },
    {
        type: 'Diners Club',
        prefixes: [[300, 305], [3095, 3095], [36, 36], [38, 39]],
        lengths: [14, 15, 16, 17, 18, 19],
        groups: [4, 6, 4]
    },
    { type: 'UnionPay', prefixes: [[62, 62]], lengths: LONG, groups: FOURS },
    { type: 'Mir', prefixes: [[2200, 2204]], lengths: LONG, groups: FOURS }
];

function clean(input: string): string {
    return typeof input === 'string' ? input.replace(/[\s-]/g, '') : '';
}

function findRule(digits: string): CardRule | undefined {
    if (!/^\d+$/.test(digits)) return undefined;
    for (let i = 0; i < CARD_RULES.length; i++) {
        const prefixes = CARD_RULES[i].prefixes;
        for (let j = 0; j < prefixes.length; j++) {
            const size = String(prefixes[j][0]).length;
            const start = parseInt(digits.substring(0, size), 10);
            if (digits.length >= size && start >= prefixes[j][0] && start <= prefixes[j][1]) {
                return CARD_RULES[i];
            }
        }
    }
    return undefined;
}

/** Card network from the leading digits. Accepts a partly typed number. */
export function getCardType(cardNumber: string): string {
    const rule = findRule(clean(cardNumber));
    return rule ? rule.type : 'Unknown';
}

/** Groups the digits the way the network prints them, with no trailing space. */
export function formatCardNumber(cardNumber: string): string {
    const digits = clean(cardNumber);
    const rule = findRule(digits);
    // The 4-6-4 and 4-6-5 layouts only apply up to their own size
    let groups = rule ? rule.groups : FOURS;
    if (digits.length > groups.reduce((a, b) => a + b, 0)) groups = FOURS;

    const parts: string[] = [];
    let at = 0;
    for (let i = 0; at < digits.length; i++) {
        const size = groups[i] || 4;
        parts.push(digits.substring(at, at + size));
        at += size;
    }
    return parts.join(' ');
}

/**
 * Stricter than isValid: accepts hyphens, and a recognised network must also have
 * a length that network issues. Unrecognised networks need 13 to 19 digits.
 */
export function validateCard(cardNumber: string): CardValidation {
    const digits = clean(cardNumber);
    const rule = findRule(digits);
    const lengthOk = rule
        ? rule.lengths.indexOf(digits.length) !== -1
        : digits.length >= 13 && digits.length <= 19;

    let message = 'credit card number entered is not valid';
    let valid = false;
    if (typeof cardNumber !== 'string') {
        message = 'input is not of type string';
    } else if (/^0+$/.test(digits)) {
        message = 'An input of all zeroes is not a valid credit card number';
    } else if (/^\d+$/.test(digits) && lengthOk && passesLuhn(digits)) {
        message = 'credit card number entered is valid';
        valid = true;
    }

    return {
        cardNumber: formatCardNumber(digits),
        cardType: rule ? rule.type : 'Unknown',
        isValid: valid,
        message: message,
        digits: digits
    };
}

function passesLuhn(digits: string): boolean {
    let sum = 0;
    for (let i = 0; i < digits.length; i++) {
        let digit = parseInt(digits.charAt(digits.length - 1 - i), 10);
        if (i % 2 === 1) {
            digit *= 2;
            if (digit > 9) digit -= 9;
        }
        sum += digit;
    }
    return sum % 10 === 0;
}
