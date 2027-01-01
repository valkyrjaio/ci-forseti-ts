/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ValueText } from '../../../../src/Forseti/Support/ValueText.ts';
import { AnyOrderList } from '../../../../src/Forseti/Vector/Data/AnyOrderList.ts';

describe('ValueText', () => {
    it.each([
        ['null', null, 'null'],
        ['undefined', undefined, 'null'],
        ['a boolean', true, 'true'],
        ['a number', 1.5, '1.5'],
        ['a number that is not finite', NaN, '<Number>'],
        ['an unescaped text', 'é/\u2028', '"é/\u2028"'],
        ['an escaped text', '"\\\n', '"\\"\\\\\\n"'],
        ['a list in its order', [2, 1, undefined], '[2,1,null]'],
        ['keys in the order of their code points', { '\u{1F600}': 1, '\uFF61': 2 }, '{"\uFF61":2,"\u{1F600}":1}'],
        [
            'the keys of each map',
            { b: [{ d: 1, c: 2 }], B: 3, 10: 4, 9: 5 },
            '{"10":4,"9":5,"B":3,"b":[{"c":2,"d":1}]}',
        ],
        ['a list that is marked', { a: new AnyOrderList([2, new AnyOrderList([1])]) }, '{"a":[2,[1]]}'],
        ['an object of a class', new Map(), '<Map>'],
        ['a function', () => 1, '<Function>'],
    ])('writes %s', (_, value: unknown, text) => {
        expect(ValueText.fromValue(value)).toBe(text);
    });
});
