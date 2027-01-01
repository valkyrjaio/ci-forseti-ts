/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { VectorDefectException } from '../../../../src/Forseti/Throwable/Exception/VectorDefectException.ts';
import { VectorFailureException } from '../../../../src/Forseti/Throwable/Exception/VectorFailureException.ts';
import { CodeTrees } from '../../../../src/Forseti/Vector/CodeTrees.ts';
import { VectorRunner } from '../../../../src/Forseti/Vector/VectorRunner.ts';
import { DoubleExceptionFixture } from '../../Fixtures/DoubleExceptionFixture.ts';
import { HarnessVectorFixture } from '../../Fixtures/HarnessVectorFixture.ts';
import { SampleFixture } from '../../Fixtures/SampleFixture.ts';
import type { SampleInput } from '../../Fixtures/SampleFixture.ts';
import { SampleErrorFixture } from '../../Fixtures/Source/SampleErrorFixture.ts';
import { SampleFirstExceptionFixture } from '../../Fixtures/Source/SampleFirstExceptionFixture.ts';

interface RunCaseInput extends SampleInput {
    consumer: Record<string, unknown>;
    trees?: string;
    requires?: string;
}

const SOURCE = join(import.meta.dirname, '../../Fixtures/Source');

const cases = HarnessVectorFixture.provide<RunCaseInput, { status: string; messageContains: string[] }>(
    'run-case',
).filter(({ input }) => (input.requires ?? 'exceptions') === 'exceptions');

function getTrees(trees: string): CodeTrees {
    switch (trees) {
        case 'two':
            return new CodeTrees(SOURCE, [import.meta.dirname]);
        case 'one':
            return new CodeTrees(import.meta.dirname, [import.meta.dirname]);
        case 'none':
            return new CodeTrees(HarnessVectorFixture.getPath('vectors'), [HarnessVectorFixture.getPath('manifests')]);
        default:
            throw new Error(`Unknown trees \`${trees}\``);
    }
}

function getNativeError(tree: string): Error {
    return tree === 'source' ? SampleErrorFixture.get() : new Error('The test failed');
}

function wrap(cause: Error): Error {
    return new SampleFirstExceptionFixture('', { cause });
}

function consume({ message, ...script }: Record<string, unknown>, input: unknown): unknown {
    const [key, value] = Object.entries(script)[0] ?? [];
    const text = typeof value === 'string' ? value : '';

    switch (key) {
        case 'returns':
        case 'returnsIntegerKeys':
        case 'returnsDecimal':
            return value;
        case 'returnsInput':
            return input;
        case 'returnsAnyOrder':
            return VectorRunner.anyOrder(value);
        case 'returnsAnyOrderIn':
            return { list: VectorRunner.anyOrder(value) };
        case 'returnsObject':
            return new (class {
                readonly value = value;
            })();
        case 'throws':
            throw SampleFixture.getError(text, typeof message === 'string' ? message : '');
        case 'throwsDouble':
            throw new DoubleExceptionFixture();
        case 'nativeErrorIn':
            throw getNativeError(text);
        case 'assertionFails':
            return expect.fail('The assertion failed');
        case 'defect':
            throw new VectorDefectException(text);
        case 'unsupported':
            return VectorRunner.unsupported(text);
        case 'wrapsDefect':
            throw wrap(new VectorDefectException(text));
        case 'wrapsNativeErrorIn':
            throw wrap(getNativeError(text));
        case 'wrapsUnsupported':
            throw wrap(new VectorFailureException(`This port does not implement the operation: ${text}`));
        default:
            throw new VectorDefectException(`Unknown consumer \`${String(key)}\``);
    }
}

describe('run-case', () => {
    it.each(cases)('$id', async ({ input, expect: expected }) => {
        const runner = SampleFixture.getRunner(getTrees(input.trees ?? 'two'));
        const outcome = await runner.check(SampleFixture.getCase(input), (value) => consume(input.consumer, value));

        expect(outcome.status, outcome.message).toBe(expected.status);
        expect(outcome.message).not.toContain('Unknown consumer');

        for (const text of expected.messageContains) {
            expect(outcome.message).toContain(text);
        }
    });
});
