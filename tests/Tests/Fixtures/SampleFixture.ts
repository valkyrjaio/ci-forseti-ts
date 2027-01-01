/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { CodeTrees } from '../../../src/Forseti/Vector/CodeTrees.ts';
import { VectorCase } from '../../../src/Forseti/Vector/Data/VectorCase.ts';
import { Comparison } from '../../../src/Forseti/Vector/Enum/Comparison.ts';
import { VectorRunner } from '../../../src/Forseti/Vector/VectorRunner.ts';
import { SampleFirstExceptionFixture } from './Source/SampleFirstExceptionFixture.ts';
import { SampleSecondExceptionFixture } from './Source/SampleSecondExceptionFixture.ts';

export interface SampleInput {
    declared: boolean;
    case: { input?: unknown; expect?: unknown; throws?: string; message?: string; fails?: boolean };
    compare?: string;
}

/**
 * Builds what the vectors of the runner describe for the sample component.
 */
export class SampleFixture {
    static getCase(input: SampleInput): VectorCase {
        return new VectorCase(
            'sample-case',
            'sample',
            input.case.input ?? null,
            input.case.expect ?? null,
            input.case.throws ?? null,
            input.case.fails ?? false,
            input.case.message ?? null,
            input.compare === 'subset' ? Comparison.SUBSET : Comparison.EXACT,
            input.declared,
        );
    }

    /**
     * Get a runner that knows a fixture by its name without the suffix.
     */
    static getRunner(trees: CodeTrees): VectorRunner {
        return new VectorRunner(trees, (error) => [error.constructor.name.replace(/Fixture$/, '')]);
    }

    static getError(name: string, message = ''): Error {
        switch (name) {
            case 'SampleFirstException':
                return new SampleFirstExceptionFixture(message);
            case 'SampleSecondException':
                return new SampleSecondExceptionFixture(message);
            default:
                throw new Error(`Unknown error \`${name}\``);
        }
    }
}
