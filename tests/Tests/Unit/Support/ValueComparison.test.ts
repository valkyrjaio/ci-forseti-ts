/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ValueComparison } from '../../../../src/Forseti/Support/ValueComparison.ts';
import { AnyOrderList } from '../../../../src/Forseti/Vector/Data/AnyOrderList.ts';

const MAP = new Map();

describe('ValueComparison', () => {
    it.each([
        ['null', null, null],
        ['null and undefined', null, undefined],
        ['null and undefined in a list', [null], [undefined]],
        ['null and undefined in a map', { a: null }, { a: undefined }],
        ['a text', 'a', 'a'],
        ['a number', 1, 1.0],
        ['a list', [1, ['a']], [1, ['a']]],
        ['an empty list', [], []],
        ['an empty map', {}, {}],
        ['an empty map and an empty list', {}, []],
        ['an empty list and an empty map', [], {}],
        ['an empty map in a map', { a: {} }, { a: [] }],
        ['the keys in another order', { a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 }],
        ['a marked list', [1, 2, 1], new AnyOrderList([2, 1, 1])],
        ['an empty marked list', [], new AnyOrderList([])],
        ['an empty map and an empty marked list', {}, new AnyOrderList([])],
        ['a marked list in a marked one', [[1, 2], [3]], new AnyOrderList([[3], new AnyOrderList([2, 1])])],
        ['null in a marked list', [1, null], new AnyOrderList([undefined, 1])],
    ])('accepts %s', (_, expected: unknown, actual: unknown) => {
        expect(ValueComparison.isEqual(expected, actual)).toBe(true);
    });

    it.each([
        ['null and false', null, false],
        ['undefined and false', false, undefined],
        ['null and an empty text', null, ''],
        ['null and an empty list', null, []],
        ['an empty list and null', [], null],
        ['an empty text and an empty list', '', []],
        ['a number and its text', 1, '1'],
        ['a number and a boolean', 1, true],
        ['two decimals', 0.08, 0.09],
        ['the order of a list', [1, 2], [2, 1]],
        ['an extra element', [1], [1, 2]],
        ['an extra null', [1], [1, null]],
        ['a missing element', [1, 2], [1]],
        ['an empty list and a list of a length only', [], new Array(2)],
        ['an extra key', { a: 1 }, { a: 1, b: 2 }],
        ['an extra key with undefined', { a: 1 }, { a: 1, b: undefined }],
        ['another key', { a: null }, { b: null }],
        ['a list and a map', [1, 2], { 0: 1, 1: 2 }],
        ['a map and a list', { 0: 1, 1: 2 }, [1, 2]],
        ['a map and an object of a class', { a: 1 }, new AggregateError([])],
        ['an empty map and an object of a class', {}, MAP],
        ['a marked list and null', null, new AnyOrderList([])],
        ['a marked list and a map', { a: 1 }, new AnyOrderList([1])],
        ['a marked list and an empty list', [], new AnyOrderList([1])],
        ['a marked list with another count', [1, 1, 2], new AnyOrderList([1, 2, 2])],
        ['a marked list with more elements', [1], new AnyOrderList([1, 1])],
    ])('rejects %s', (_, expected: unknown, actual: unknown) => {
        expect(ValueComparison.isEqual(expected, actual)).toBe(false);
    });

    it.each([
        ['a key that the map does not list', { a: { b: 1 } }, { a: { b: 2, c: 3 }, d: 4 }, { a: { b: 2 } }],
        ['a missing key', { a: null, b: 1 }, { b: null }, { b: null }],
        ['a key that only a prototype holds', { a: 1 }, { a: 1, toString: 2 }, { a: 1 }],
        ['a list', { a: [1] }, { a: [1, 2] }, { a: [1, 2] }],
        ['a map inside a list', [{ a: 1 }], [{ a: 1, b: 2 }], [{ a: 1, b: 2 }]],
        ['an empty map', { a: {} }, { a: { b: 1 } }, { a: { b: 1 } }],
        ['a list where a map is expected', { 1: 2 }, [1, 2], [1, 2]],
        ['a result that is no map', { a: 1 }, MAP, MAP],
    ])('takes the subset of %s', (_, expected: unknown, actual: unknown, subset: unknown) => {
        expect(ValueComparison.getSubset(expected, actual)).toStrictEqual(subset);
    });
});
