/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ValueMap } from '../../../../src/Forseti/Support/ValueMap.ts';

describe('ValueMap', () => {
    it.each([
        ['a map', { a: 1 }, true],
        ['a map with no prototype', Object.create(null), true],
        ['a list', [1], false],
        ['null', null, false],
        ['a text', 'a', false],
        ['an object of a class', new Map(), false],
    ])('tells %s', (_, value: unknown, isMap) => {
        expect(ValueMap.isMap(value)).toBe(isMap);
    });

    it('gives the first unknown key', () => {
        expect(ValueMap.getUnknownKey({ a: 1, c: 2, b: 3 }, ['a'])).toBe('c');
        expect(ValueMap.getUnknownKey({ a: 1 }, ['a', 'b'])).toBeUndefined();
    });
});
