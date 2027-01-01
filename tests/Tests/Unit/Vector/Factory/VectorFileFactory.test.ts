/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { VectorDefectException } from '../../../../../src/Forseti/Throwable/Exception/VectorDefectException.ts';
import { VectorCase } from '../../../../../src/Forseti/Vector/Data/VectorCase.ts';
import { Comparison } from '../../../../../src/Forseti/Vector/Enum/Comparison.ts';
import { VectorFileFactory } from '../../../../../src/Forseti/Vector/Factory/VectorFileFactory.ts';

const CASE = { id: 'a', expect: 1 };

describe('VectorFileFactory', () => {
    it('creates a file of every port', () => {
        const file = VectorFileFactory.fromMap(
            'a.b.c',
            {
                operation: 'a.b.c',
                returns: 'any',
                cases: [
                    { id: '1', expect: null },
                    { id: 'b', fails: true },
                ],
            },
            true,
        );

        expect(file.adapter).toBeNull();
        expect(file.cases).toStrictEqual([
            new VectorCase('1', 'a', null, null, null, false, null, Comparison.EXACT, true),
            new VectorCase('b', 'a', null, null, null, true, null, Comparison.EXACT, true),
        ]);
    });

    it.each([
        ['no operation', { cases: [CASE] }, 'it names the operation ``'],
        ['a null compare', { operation: 'a.b', compare: null, cases: [CASE] }, '`compare` must be `subset`'],
        ['a null adapter', { operation: 'a.b', adapter: null, cases: [CASE] }, '`adapter` must be a string'],
        ['cases that are no list', { operation: 'a.b', cases: 'a' }, 'it holds no cases'],
        ['a map of cases', { operation: 'a.b', cases: { a: CASE } }, 'it holds no cases'],
        ['the adapter before the cases', { operation: 'a.b', adapter: 1 }, '`adapter` must be a string'],
        [
            'an unknown case key before the outcome',
            { operation: 'a.b', cases: [{ id: 'a', throw: 'b' }] },
            'the case `a` holds the unknown key `throw`',
        ],
        ['an unknown key before the operation', { case: 1 }, 'it holds the unknown key `case`'],
        ['the operation before the compare', { operation: 'b', compare: 1 }, 'it names the operation `b`'],
        ['the compare before the adapter', { operation: 'a.b', compare: 1, adapter: 1 }, '`compare` must be `subset`'],
        [
            'a repeated id before the keys of the case',
            { operation: 'a.b', cases: [CASE, { id: 'a', throw: 'b' }] },
            'the id `a` appears twice',
        ],
        ['an empty id', { operation: 'a.b', cases: [CASE, { ...CASE, id: '' }] }, 'case 1 has no id'],
        ['an id that is no string', { operation: 'a.b', cases: [{ ...CASE, id: 1 }] }, 'case 0 has no id'],
        ['a case that is no map', { operation: 'a.b', cases: [CASE, 1] }, 'case 1 has no id'],
        [
            'the first case before the id of the next one',
            { operation: 'a.b', cases: [{ id: 'a' }, {}] },
            'the case `a` must hold one of `expect`, `throws` and `fails`',
        ],
    ])('rejects %s', (_, map, reason) => {
        expect(() => VectorFileFactory.fromMap('a.b', map, true)).toThrow(
            new VectorDefectException(`The vector file of the operation \`a.b\` is not valid: ${reason}`),
        );
    });
});
