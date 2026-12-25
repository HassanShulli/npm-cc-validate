'use strict';
var expect = require('chai').expect;
var cc = require('../dist/index.js');

describe('isValid stays exactly as released in 2.0.6', () => {
    // Expected values recorded from the published 2.0.6 package, quirks included
    [
        ['4196221438170266', '4196 2214 3817 0266 ', 'Visa', true],
        ['4111-1111-1111-1111', '4111 -1111 -1111 -1111 ', 'Visa', false],
        ['378282246310005', '3782 8224 6310 005', 'American Express', true],
        ['4222222222222', '4222 2222 2222 2', 'Unknown', true],
        ['2799000000000001', '2799 0000 0000 0001 ', 'MasterCard', true],
        ['3782822463100052', '3782 8224 6310 0052 ', 'Unknown', true]
    ].forEach(c => it(c[0], () => {
        expect(cc.isValid(c[0])).to.deep.equal({
            cardNumber: c[1], cardType: c[2], isValid: c[3],
            message: 'credit card number entered is ' + (c[3] ? 'valid' : 'not valid')
        });
    }));
});

describe('validateCard', () => {
    [
        ['4111-1111-1111-1111', '4111 1111 1111 1111', 'Visa', true],
        ['4222222222222', '4222 2222 2222 2', 'Visa', true],
        ['41111111111111113', '4111 1111 1111 1111 3', 'Visa', false],
        ['378282246310005', '3782 822463 10005', 'American Express', true],
        ['3782822463100052', '3782 8224 6310 0052', 'American Express', false],
        ['30569309025904', '3056 930902 5904', 'Diners Club', true],
        ['2221000000000009', '2221 0000 0000 0009', 'MasterCard', true],
        ['2799000000000001', '2799 0000 0000 0001', 'Unknown', true],
        ['2200000000000004', '2200 0000 0000 0004', 'Mir', true],
        ['6200000000000005', '6200 0000 0000 0005', 'UnionPay', true],
        ['501800000009', '5018 0000 0009', 'Maestro', true],
        ['411111111111111a', '4111 1111 1111 111a', 'Unknown', false]
    ].forEach(c => it(c[0], () => {
        var r = cc.validateCard(c[0]);
        expect([r.cardNumber, r.cardType, r.isValid]).to.deep.equal(c.slice(1));
        expect(r.message).to.equal('credit card number entered is ' + (c[3] ? 'valid' : 'not valid'));
        expect(r.digits).to.equal(c[0].replace(/-/g, ''));
    }));
    it('rejects zeroes, empty and non-string input without throwing', () => {
        expect(cc.validateCard('0000 0000 0000 0000').message).to.match(/all zeroes/);
        [undefined, null, 4111111111111111, {}].forEach(v => {
            expect(cc.validateCard(v).isValid).to.equal(false);
            expect(cc.validateCard(v).message).to.equal('input is not of type string');
        });
        expect(cc.validateCard('').isValid).to.equal(false);
    });
});

describe('getCardType and formatCardNumber on partial input', () => {
    it('detects the network as soon as the prefix is known', () => {
        expect(cc.getCardType('4')).to.equal('Visa');
        expect(cc.getCardType('37')).to.equal('American Express');
        expect(cc.getCardType('222')).to.equal('Unknown');
        expect(cc.getCardType('2221')).to.equal('MasterCard');
        expect(cc.getCardType('622126')).to.equal('Discover');
    });
    it('formats while typing', () => {
        expect(cc.formatCardNumber('41111')).to.equal('4111 1');
        expect(cc.formatCardNumber('37828224631')).to.equal('3782 822463 1');
        expect(cc.formatCardNumber('')).to.equal('');
    });
});
