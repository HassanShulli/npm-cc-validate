export interface ValidationResult {
    cardNumber: string;
    cardType: string;
    isValid: boolean;
    message: string;
}
export declare function isValid(cardNumber: string): ValidationResult;
export interface CardValidation extends ValidationResult {
    digits: string;
}
/** Card network from the leading digits. Accepts a partly typed number. */
export declare function getCardType(cardNumber: string): string;
/** Groups the digits the way the network prints them, with no trailing space. */
export declare function formatCardNumber(cardNumber: string): string;
/**
 * Stricter than isValid: accepts hyphens, and a recognised network must also have
 * a length that network issues. Unrecognised networks need 13 to 19 digits.
 */
export declare function validateCard(cardNumber: string): CardValidation;
