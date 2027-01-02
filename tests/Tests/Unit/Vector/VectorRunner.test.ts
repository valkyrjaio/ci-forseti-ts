/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import assert from 'node:assert';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { Outcome } from '../../../../src/Forseti/Outcome/Data/Outcome.ts';
import { OutcomeStatus } from '../../../../src/Forseti/Outcome/Enum/OutcomeStatus.ts';
import { VectorDefectException } from '../../../../src/Forseti/Throwable/Exception/VectorDefectException.ts';
import { CodeTrees } from '../../../../src/Forseti/Vector/CodeTrees.ts';
import { AnyOrderList } from '../../../../src/Forseti/Vector/Data/AnyOrderList.ts';
import { VectorCase } from '../../../../src/Forseti/Vector/Data/VectorCase.ts';
import { Comparison } from '../../../../src/Forseti/Vector/Enum/Comparison.ts';
import { VectorInput } from '../../../../src/Forseti/Vector/VectorInput.ts';
import { VectorRunner } from '../../../../src/Forseti/Vector/VectorRunner.ts';
import { SampleErrorFixture } from '../../Fixtures/Source/SampleErrorFixture.ts';
import { SampleFirstExceptionFixture } from '../../Fixtures/Source/SampleFirstExceptionFixture.ts';

const TREES = new CodeTrees(join(import.meta.dirname, '../../Fixtures/Source'), [import.meta.dirname]);

const PASS = new Outcome(OutcomeStatus.PASS);

function createCase(throws: string | null, fails = false, expected: unknown = null): VectorCase {
    return new VectorCase('a', 'sample', null, expected, throws, fails, null, Comparison.EXACT, true);
}

function getFailure(message: string): Outcome {
    return new Outcome(OutcomeStatus.FAILURE, message);
}

function getDefect(reason: string): Outcome {
    return new Outcome(OutcomeStatus.DEFECT, `The test itself failed, not the operation: ${reason}`);
}

describe('VectorRunner', () => {
    const names = (): string[] => ['Outer', 'Inner'];

    it.each<[string, ((error: Error) => string[]) | null, Error, string | null, Outcome]>([
        ['the class name by default', null, new SampleFirstExceptionFixture('a'), 'SampleFirstExceptionFixture', PASS],
        ['the class name of a native error', null, SampleErrorFixture.get(), 'Error', PASS],
        ['an inner shared name', names, new SampleFirstExceptionFixture('a'), 'Inner', PASS],
        [
            'the outermost name in a message',
            names,
            new SampleFirstExceptionFixture('a'),
            null,
            getFailure('The operation threw `Outer`: a'),
        ],
        [
            'an error with no shared name',
            (): string[] => [],
            new SampleFirstExceptionFixture('a'),
            'SampleFirstExceptionFixture',
            getFailure(
                'Expected `SampleFirstExceptionFixture`, and the operation threw `SampleFirstExceptionFixture`: a',
            ),
        ],
        [
            'a defect that two errors wrap',
            null,
            new SampleFirstExceptionFixture('a', {
                cause: new SampleFirstExceptionFixture('b', { cause: new Error('c') }),
            }),
            'SampleFirstExceptionFixture',
            getDefect('c'),
        ],
    ])('reads %s', async (_, getNames, error, throws, outcome) => {
        const runner = new VectorRunner(TREES, getNames);

        expect(
            await runner.check(createCase(throws), () => {
                throw error;
            }),
        ).toStrictEqual(outcome);
    });

    it.each([
        ['an error of a class of the language', () => JSON.parse('{') as unknown],
        ['an error of a class of the platform', () => atob('é')],
        ['an assertion of node', () => assert.fail('a')],
        [
            'a matcher of Vitest',
            () => {
                expect(1).toBe(2);
            },
        ],
        [
            'a matcher that a test adds',
            () => {
                expect.extend({ toBeAbsent: () => ({ pass: false, message: () => 'a' }) });
                (expect(1) as unknown as { toBeAbsent: () => void }).toBeAbsent();
            },
        ],
    ])('takes %s as a defect', async (_, consumer: () => unknown) => {
        expect((await new VectorRunner(TREES).check(createCase(null, true), consumer)).status).toBe(
            OutcomeStatus.DEFECT,
        );
    });

    it('takes an error of a class that extends a native one as a result', async () => {
        class SampleTypeError extends TypeError {}

        expect(
            await new VectorRunner(TREES).check(createCase('SampleTypeError'), () => {
                throw new SampleTypeError('a');
            }),
        ).toStrictEqual(PASS);
    });

    it.each([
        ['a text', 'a', '"a"'],
        ['nothing', undefined, 'null'],
    ])('takes %s that is thrown as a defect', async (_, value: unknown, text) => {
        expect(
            await new VectorRunner(TREES).check(createCase(null, true), () => {
                throw value;
            }),
        ).toStrictEqual(getDefect(text));
    });

    it('ignores a cause that is no error', async () => {
        const runner = new VectorRunner(TREES);

        expect(
            await runner.check(createCase(null, true), () => {
                throw new SampleFirstExceptionFixture('a', { cause: 'b' });
            }),
        ).toStrictEqual(PASS);
    });

    it('waits for the result of the closure', async () => {
        const runner = new VectorRunner(TREES);

        expect(await runner.check(createCase(null, false, 'a'), () => Promise.resolve('a'))).toStrictEqual(PASS);
        expect(
            await runner.check(createCase(null, true), () => Promise.reject(new SampleFirstExceptionFixture('a'))),
        ).toStrictEqual(PASS);
    });

    it('takes a wrong call of the harness as a defect, where the port wraps its error', async () => {
        const outcome = await new VectorRunner(TREES).check(createCase(null, true), () => {
            try {
                return VectorInput.name('a', undefined as unknown as Record<string, unknown>);
            } catch (error) {
                throw new SampleFirstExceptionFixture('a', { cause: error });
            }
        });

        expect(outcome.status).toBe(OutcomeStatus.DEFECT);
    });

    it('leaves an error of the platform to the error that wraps it', async () => {
        // The closure returns the promise, so the error holds no frame of the closure
        const read = (): Promise<string> =>
            readFile(join(import.meta.dirname, 'absent'), 'utf8').catch((error: unknown) => {
                throw new SampleFirstExceptionFixture('a', { cause: error });
            });

        expect(await new VectorRunner(TREES).check(createCase(null, true), read)).toStrictEqual(PASS);
    });

    it('reads a result with no value as null', async () => {
        expect(await new VectorRunner(TREES).check(createCase(null), () => undefined)).toStrictEqual(PASS);
    });

    it('marks only a list', () => {
        expect(VectorRunner.anyOrder([1, 2])).toStrictEqual(new AnyOrderList([1, 2]));
        expect(VectorRunner.anyOrder({ a: 1 })).toStrictEqual({ a: 1 });
        expect(VectorRunner.anyOrder(null)).toBeNull();
    });

    it('waits for each step and for its projection', async () => {
        const results = await new VectorRunner(TREES).runSteps(
            [{ call: 'a' }, { call: 'b', catches: true }, { call: 'same', args: [0, 0] }],
            (step) => (step.call === 'a' ? Promise.resolve(1) : Promise.reject(new SampleFirstExceptionFixture('b'))),
            (_, result) => Promise.resolve([result]),
        );

        expect(results).toStrictEqual([[1], 'SampleFirstExceptionFixture', true]);
    });

    it('gives the raw result of each step where the test projects none', async () => {
        const results = await new VectorRunner(TREES).runSteps([{ call: 'a' }, { call: 'b' }], (step) =>
            step.call === 'a' ? undefined : 1,
        );

        expect(results).toStrictEqual([null, 1]);
    });

    it('keeps the result of a step when a later step changes it', async () => {
        const list: number[] = [];
        const steps = [{ call: 'all' }, { call: 'add' }, { call: 'all' }, { call: 'same', args: [0, 2] }];
        const results = await new VectorRunner(TREES).runSteps(steps, (step) =>
            step.call === 'all' ? list : list.push(1),
        );

        expect(results).toStrictEqual([[], 1, [1], true]);
    });

    it('keeps null for a caught step that compares two steps', async () => {
        const steps = [{ call: 'a' }, { call: 'same', args: [0, 0], catches: true }];

        expect(await new VectorRunner(TREES).runSteps(steps, () => 1)).toStrictEqual([1, null]);
    });

    it.each([
        ['one argument only', [0], 'The test reads an integer, and the vector holds null'],
        ['a step before the first', [0, -1], 'The step `same` names the step -1, which did not run yet'],
        ['the step itself', [0, 1], 'The step `same` names the step 1, which did not run yet'],
    ])('rejects a comparison with %s', async (_, args, message) => {
        const steps = [{ call: 'a' }, { call: 'same', args }];

        await expect(new VectorRunner(TREES).runSteps(steps, () => 1)).rejects.toThrow(
            new VectorDefectException(message),
        );
    });

    it('catches no defect in a nested step', async () => {
        const runner = new VectorRunner(TREES);
        const steps = [{ call: 'a', catches: true }];
        const call = (): never => {
            throw new VectorDefectException('The test maps no call `a`');
        };

        await expect(runner.runNestedSteps(steps, call)).rejects.toThrow('The test maps no call `a`');
        expect(() => {
            runner.runNestedStepsSync(steps, call);
        }).toThrow('The test maps no call `a`');
    });

    it('compares nested steps, with null for a caught one', async () => {
        const runner = new VectorRunner(TREES);
        const steps = [
            { call: 'a', catches: true },
            { call: 'same', args: [0, 0] },
            { call: 'same', args: [1, 3] },
        ];
        const call = (): never => {
            throw new SampleFirstExceptionFixture('a');
        };

        await expect(runner.runNestedSteps(steps, call)).rejects.toThrow('names the step 3');
        expect(() => {
            runner.runNestedStepsSync(steps, call);
        }).toThrow('names the step 3');
    });

    // Vitest fails the run for a promise whose error nothing handles
    it.each([
        ['succeeds', (): Promise<void> => Promise.resolve()],
        ['fails', (): Promise<void> => Promise.reject(new SampleFirstExceptionFixture('a'))],
    ])('rejects a promise of a nested step that %s', (_, call) => {
        expect(() => {
            new VectorRunner(TREES).runNestedStepsSync([{ call: 'a', catches: true }], call);
        }).toThrow(new VectorDefectException('The step `a` gives a promise where nothing waits for it'));
    });
});
