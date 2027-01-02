/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { VectorDefectException } from '../../../../../src/Forseti/Throwable/Exception/VectorDefectException.ts';
import { VectorStep } from '../../../../../src/Forseti/Vector/Data/VectorStep.ts';
import { VectorStepFactory } from '../../../../../src/Forseti/Vector/Factory/VectorStepFactory.ts';

describe('VectorStepFactory', () => {
    it('reads each key of a step', () => {
        const steps = [{ call: 'a', args: [1, null], on: 'child', catches: true }];

        expect(VectorStepFactory.fromInput(steps, 'parent')).toStrictEqual([
            new VectorStep('a', [1, null], 'child', true),
        ]);
    });

    it('gives each key that a step leaves out its default', () => {
        expect(VectorStepFactory.fromInput([{ call: 'a' }], 'parent')).toStrictEqual([
            new VectorStep('a', [], 'parent', false),
        ]);
        expect(VectorStepFactory.fromInput([{ call: 'a' }], null)).toStrictEqual([new VectorStep('a')]);
    });

    it.each([
        ['a step with no call', [{ call: 'a' }, { args: [] }], 'Step 1 has no `call`'],
        ['an unknown key', [{ call: 'a', argument: 1 }], 'Step 0 holds the unknown key `argument`'],
        ['a step that is no map', ['a'], 'The test reads a map, and the vector holds "a"'],
        ['an input with no list', null, 'The test reads a list, and the vector holds null'],
        ['an object that is no text', [{ call: 'a', on: 1 }], 'The test reads a string, and the vector holds 1'],
    ])('rejects %s', (_, steps: unknown, message) => {
        expect(() => VectorStepFactory.fromInput(steps, null)).toThrow(new VectorDefectException(message));
    });
});
