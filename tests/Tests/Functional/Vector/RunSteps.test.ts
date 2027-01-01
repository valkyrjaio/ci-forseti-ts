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
import { CodeTrees } from '../../../../src/Forseti/Vector/CodeTrees.ts';
import { VectorStep } from '../../../../src/Forseti/Vector/Data/VectorStep.ts';
import { VectorInput } from '../../../../src/Forseti/Vector/VectorInput.ts';
import { VectorRunner } from '../../../../src/Forseti/Vector/VectorRunner.ts';
import { HarnessVectorFixture } from '../../Fixtures/HarnessVectorFixture.ts';
import { SampleFixture } from '../../Fixtures/SampleFixture.ts';
import type { SampleInput } from '../../Fixtures/SampleFixture.ts';

class LabelFixture {
    constructor(readonly label: string) {}
}

/**
 * Runs the calls that the vectors give the scripted object.
 */
class ScriptFixture {
    private readonly totals = new Map<string, number>();

    private readonly objects = new Map<string, LabelFixture>();

    constructor(private readonly runNested: (steps: unknown, call: (step: VectorStep) => unknown) => unknown) {}

    call(step: VectorStep): unknown {
        const on = step.on ?? 'parent';

        switch (step.call) {
            case 'add':
                this.totals.set(on, this.getTotal(on) + VectorInput.integer(step.args[0]));

                return undefined;
            case 'total':
                return this.getTotal(on);
            case 'object':
                return this.getObject(VectorInput.string(step.args[0]));
            case 'newObject':
                return new LabelFixture(VectorInput.string(step.args[0]));
            case 'throw':
                throw SampleFixture.getError(VectorInput.string(step.args[0]));
            case 'nativeError':
                throw new Error('The test failed');
            case 'rejected':
                return undefined;
            case 'unsupported':
                return VectorRunner.unsupported('no greeter');
            case 'nested':
                return this.runNested(step.args[0], (nested) =>
                    this.call(new VectorStep(nested.call, nested.args, nested.on ?? on)),
                );
            default:
                throw new VectorDefectException(`The test maps no call \`${step.call}\``);
        }
    }

    project(step: VectorStep, result: unknown): unknown {
        if (step.call === 'rejected') {
            throw SampleFixture.getError(VectorInput.string(step.args[0]));
        }

        return result instanceof LabelFixture ? result.label : result;
    }

    private getTotal(on: string): number {
        return this.totals.get(on) ?? 0;
    }

    private getObject(label: string): LabelFixture {
        const object = this.objects.get(label) ?? new LabelFixture(label);

        this.objects.set(label, object);

        return object;
    }
}

const cases = HarnessVectorFixture.provide<SampleInput, { status: string; messageContains: string[] }>('run-steps');
const runner = SampleFixture.getRunner(
    new CodeTrees(join(import.meta.dirname, '../../Fixtures/Source'), [import.meta.dirname]),
);

type RunNested = ConstructorParameters<typeof ScriptFixture>[0];

describe.each<[string, RunNested]>([
    [
        'nested steps that wait',
        (steps, call) => runner.runNestedSteps(steps, (step) => Promise.resolve().then(() => call(step))),
    ],
    [
        'nested steps that do not wait',
        (steps, call) => {
            runner.runNestedStepsSync(steps, call);
        },
    ],
])('run-steps with %s', (_, runNested) => {
    it.each(cases)('$id', async ({ input, expect: expected }) => {
        const script = new ScriptFixture(runNested);
        const outcome = await runner.check(SampleFixture.getCase(input), (value) =>
            runner.runSteps(
                VectorInput.map(value)['steps'],
                (step) => script.call(step),
                (step, result) => script.project(step, result),
            ),
        );

        expect(outcome.status, outcome.message).toBe(expected.status);

        for (const text of expected.messageContains) {
            expect(outcome.message).toContain(text);
        }
    });
});
