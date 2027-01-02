/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ValueCopy } from '../../../../src/Forseti/Support/ValueCopy.ts';
import { AnyOrderList } from '../../../../src/Forseti/Vector/Data/AnyOrderList.ts';

describe('ValueCopy', () => {
    it('copies each list and each map', () => {
        const list = [1];
        const map: Record<string, unknown> = { a: list };
        const value = { list: [list], map, marked: new AnyOrderList([list]) };
        const copy = ValueCopy.fromValue(value);

        list.push(2);
        map['b'] = 3;

        expect(copy).toStrictEqual({ list: [[1]], map: { a: [1] }, marked: new AnyOrderList([[1]]) });
    });

    it.each([
        ['a text', 'a'],
        ['null', null],
        ['undefined', undefined],
        ['an object of a class', new Map()],
    ])('keeps %s', (_, value: unknown) => {
        expect(ValueCopy.fromValue(value)).toBe(value);
    });
});
