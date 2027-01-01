/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { VectorCase } from '../../../../../src/Forseti/Vector/Data/VectorCase.ts';
import { Comparison } from '../../../../../src/Forseti/Vector/Enum/Comparison.ts';

describe('VectorCase', () => {
    it('gives a copy with another input', () => {
        const vectorCase = new VectorCase('a', 'sample', 1, 3, 'A', false, 'The name.', Comparison.SUBSET, true);

        expect(vectorCase.withInput(2)).toStrictEqual(
            new VectorCase('a', 'sample', 2, 3, 'A', false, 'The name.', Comparison.SUBSET, true),
        );
        expect(vectorCase.input).toBe(1);
    });

    it('keeps the class and the fields of a subclass', () => {
        class VectorCaseChild extends VectorCase {
            port = 'sample';
        }

        const vectorCase = new VectorCaseChild('a', 'sample', 1, 3, null, false, null, Comparison.EXACT, true);

        vectorCase.port = 'other';

        const copy = vectorCase.withInput(2);

        expect(copy).toBeInstanceOf(VectorCaseChild);
        expect(copy.port).toBe('other');
    });
});
