/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { Outcome } from '../Outcome/Data/Outcome.ts';
import { OutcomeStatus } from '../Outcome/Enum/OutcomeStatus.ts';
import { ValueComparison } from '../Support/ValueComparison.ts';
import { ValueCopy } from '../Support/ValueCopy.ts';
import { ValueText } from '../Support/ValueText.ts';
import { VectorDefectException } from '../Throwable/Exception/VectorDefectException.ts';
import { VectorFailureException } from '../Throwable/Exception/VectorFailureException.ts';
import type { CodeTrees } from './CodeTrees.ts';
import { AnyOrderList } from './Data/AnyOrderList.ts';
import type { VectorCase } from './Data/VectorCase.ts';
import type { VectorStep } from './Data/VectorStep.ts';
import { Comparison } from './Enum/Comparison.ts';
import { VectorStepFactory } from './Factory/VectorStepFactory.ts';
import { VectorInput } from './VectorInput.ts';

export class VectorRunner {
    /** The errors that a test framework, or `node:assert`, raises for a failed assertion. */
    protected static readonly ASSERTION_ERRORS: readonly string[] = ['AssertionError', 'JestExtendError'];

    /**
     * @param trees Tells an error of the test from one of the port
     * @param names Gives the shared names of an error, the outermost first, or null for the class name
     */
    constructor(
        protected readonly trees: CodeTrees,
        protected readonly names: ((error: Error) => readonly string[]) | null = null,
    ) {}

    /**
     * Mark a list whose order does not count.
     *
     * @return The marked list, or the value itself when it is no list
     */
    static anyOrder(value: unknown): unknown {
        return Array.isArray(value) ? new AnyOrderList(value) : value;
    }

    /**
     * Report that the port has no code for the operation.
     */
    static unsupported(reason: string): never {
        throw new VectorFailureException(`This port does not implement the operation: ${reason}`);
    }

    /**
     * Check one case against the code of the port.
     *
     * @param consumer Calls the code with the input, and gives the projected result or a promise of it
     */
    async check(vectorCase: VectorCase, consumer: (input: unknown) => unknown): Promise<Outcome> {
        const outcome = await this.getOutcome(vectorCase, consumer);

        if (vectorCase.declared || outcome.status !== OutcomeStatus.FAILURE) {
            return outcome;
        }

        return new Outcome(
            OutcomeStatus.GAP,
            `Gap: parity.json does not declare the component \`${vectorCase.component}\`. ${outcome.message}`,
        );
    }

    /**
     * Run the steps of an input in order, and get the result of each step.
     *
     * @param steps   The `steps` of the input
     * @param call    Runs one step, and gives its raw result or a promise of it
     * @param project Turns a raw result into neutral data
     */
    async runSteps(
        steps: unknown,
        call: (step: VectorStep) => unknown,
        project: (step: VectorStep, result: unknown) => unknown = (_, result) => result,
    ): Promise<unknown[]> {
        const list = VectorStepFactory.fromInput(steps, 'parent');
        const raw: unknown[] = [];
        const results: unknown[] = [];

        for (const [index, step] of list.entries()) {
            try {
                raw.push(this.getKept(step, await this.runStep(step, raw, call)));
                const result = this.isProjected(step) ? await project(step, raw[index]) : raw[index];

                // A later step can change a list or a map that the port keeps
                results.push(ValueCopy.fromValue(result));
            } catch (throwable) {
                results.push(this.catchStep(step, index, index === list.length - 1, throwable));
                raw[index] = null;
            }
        }

        return results;
    }

    /**
     * Run a list of steps inside a call that waits for them.
     *
     * @param steps The list of steps
     * @param call  Runs one step. A step that names no object has no `on`
     */
    async runNestedSteps(steps: unknown, call: (step: VectorStep) => unknown): Promise<void> {
        const raw: unknown[] = [];

        for (const step of VectorStepFactory.fromInput(steps, null)) {
            try {
                raw.push(this.getKept(step, await this.runStep(step, raw, call)));
            } catch (throwable) {
                raw.push(this.catchNestedStep(step, throwable));
            }
        }
    }

    /**
     * Run a list of steps inside a call that cannot wait, such as a factory of a container.
     *
     * @param steps The list of steps
     * @param call  Runs one step, and gives no promise. A step that names no object has no `on`
     */
    runNestedStepsSync(steps: unknown, call: (step: VectorStep) => unknown): void {
        const raw: unknown[] = [];

        for (const step of VectorStepFactory.fromInput(steps, null)) {
            try {
                const result = this.runStep(step, raw, call);

                // Nothing would wait for it, so an error of the step would be lost
                if (result instanceof Promise) {
                    // An error that nothing handles would show in the run beside the defect
                    result.catch(() => undefined);

                    throw new VectorDefectException(
                        `The step \`${step.call}\` gives a promise where nothing waits for it`,
                    );
                }

                raw.push(this.getKept(step, result));
            } catch (throwable) {
                raw.push(this.catchNestedStep(step, throwable));
            }
        }
    }

    /**
     * Run one step, and get its raw result.
     *
     * @param raw The raw result of each earlier step
     */
    protected runStep(step: VectorStep, raw: readonly unknown[], call: (step: VectorStep) => unknown): unknown {
        return step.call === 'same'
            ? this.getEarlierResult(step, 0, raw) === this.getEarlierResult(step, 1, raw)
            : call(step);
    }

    /**
     * Get the raw result that a later step can name.
     */
    protected getKept(step: VectorStep, result: unknown): unknown {
        return step.catches ? null : (result ?? null);
    }

    protected isProjected(step: VectorStep): boolean {
        return !step.catches && step.call !== 'same';
    }

    /**
     * Get the result of a step that threw, or throw when the step does not catch.
     */
    protected catchStep(step: VectorStep, index: number, isLast: boolean, throwable: unknown): string {
        if (!this.isResult(throwable)) {
            throw throwable;
        }

        if (step.catches) {
            return this.getName(throwable);
        }

        if (isLast) {
            throw throwable;
        }

        throw new VectorFailureException(
            `Step ${String(index)} \`${step.call}\` threw before the last step: ${this.describe(throwable)}`,
            { cause: throwable },
        );
    }

    /**
     * Get the raw result of a nested step that threw, or throw when the step does not catch.
     */
    protected catchNestedStep(step: VectorStep, throwable: unknown): null {
        if (!step.catches || !this.isResult(throwable)) {
            throw throwable;
        }

        return null;
    }

    /**
     * Get the raw result of the earlier step that an argument of `same` names.
     */
    protected getEarlierResult(step: VectorStep, argument: number, raw: readonly unknown[]): unknown {
        const index = VectorInput.integer(step.args[argument]);

        if (!(index in raw)) {
            throw new VectorDefectException(`The step \`same\` names the step ${String(index)}, which did not run yet`);
        }

        return raw[index];
    }

    protected async getOutcome(vectorCase: VectorCase, consumer: (input: unknown) => unknown): Promise<Outcome> {
        let result: unknown;

        try {
            result = await consumer(vectorCase.input);
        } catch (throwable) {
            return this.getOutcomeOfThrowable(vectorCase, throwable);
        }

        return this.getOutcomeOfResult(vectorCase, result);
    }

    protected getOutcomeOfResult(vectorCase: VectorCase, result: unknown): Outcome {
        if (vectorCase.throws !== null) {
            return this.getFailure(
                `Expected \`${vectorCase.throws}\`, and the operation returned ${ValueText.fromValue(result)}`,
            );
        }

        if (vectorCase.fails) {
            return this.getFailure(`Expected the operation to fail, and it returned ${ValueText.fromValue(result)}`);
        }

        const actual =
            vectorCase.compare === Comparison.SUBSET ? ValueComparison.getSubset(vectorCase.expect, result) : result;

        return ValueComparison.isEqual(vectorCase.expect, actual)
            ? new Outcome(OutcomeStatus.PASS)
            : this.getFailure(
                  `Expected: ${ValueText.fromValue(vectorCase.expect)}. Actual: ${ValueText.fromValue(actual)}`,
              );
    }

    protected getOutcomeOfThrowable(vectorCase: VectorCase, throwable: unknown): Outcome {
        // A value that is no error has no stack, so nothing tells who threw it
        if (!(throwable instanceof Error)) {
            return this.getDefectOutcome(ValueText.fromValue(throwable));
        }

        const defect = this.getDefect(throwable);

        if (defect !== null) {
            return this.getDefectOutcome(defect.message);
        }

        const failure = this.getFailureOfError(throwable);

        if (failure !== null) {
            return this.getFailure(failure.message);
        }

        if (vectorCase.fails) {
            return new Outcome(OutcomeStatus.PASS);
        }

        return vectorCase.throws === null
            ? this.getFailure(`The operation threw ${this.describe(throwable)}`)
            : this.compareError(vectorCase.throws, vectorCase.message, throwable);
    }

    protected compareError(name: string, message: string | null, error: Error): Outcome {
        if (!this.getNames(error).includes(name)) {
            return this.getFailure(`Expected \`${name}\`, and the operation threw ${this.describe(error)}`);
        }

        if (message !== null && message !== error.message) {
            return this.getFailure(
                `Expected the message ${ValueText.fromValue(message)}, and the operation threw the message ` +
                    ValueText.fromValue(error.message),
            );
        }

        return new Outcome(OutcomeStatus.PASS);
    }

    /**
     * Get the error in a chain that is a defect of the test, or null when the operation raised each one.
     */
    protected getDefect(error: Error): Error | null {
        return this.getCause(error, (cause) => {
            if (cause instanceof VectorDefectException || this.isAssertionError(cause)) {
                return true;
            }

            // A cause of an unknown origin leaves the decision to the error that wraps it
            return this.isNativeError(cause) && (this.trees.isRaisedByTests(cause) ?? cause === error);
        });
    }

    /**
     * Check whether the test framework raised an error for a failed assertion.
     */
    protected isAssertionError(error: Error): boolean {
        return (this.constructor as typeof VectorRunner).ASSERTION_ERRORS.includes(this.getClassName(error));
    }

    /**
     * Check whether the language or its standard library declares the class of an error.
     */
    protected isNativeError(error: Error): boolean {
        return (globalThis as Record<string, unknown>)[this.getClassName(error)] === error.constructor;
    }

    /**
     * Get the failure that an error carries, which satisfies no case.
     */
    protected getFailureOfError(error: Error): Error | null {
        return this.getCause(error, (cause) => cause instanceof VectorFailureException);
    }

    /**
     * Check whether a throwable is a result of the operation, and not a defect or a failure that leaves the steps.
     */
    protected isResult(throwable: unknown): throwable is Error {
        return (
            throwable instanceof Error &&
            this.getDefect(throwable) === null &&
            this.getFailureOfError(throwable) === null
        );
    }

    /**
     * Get the first error in a chain that a check accepts.
     */
    protected getCause(error: Error, accepts: (cause: Error) => boolean): Error | null {
        for (let cause: unknown = error; cause instanceof Error; cause = cause.cause) {
            if (accepts(cause)) {
                return cause;
            }
        }

        return null;
    }

    /**
     * Write the name and the message of an error.
     */
    protected describe(error: Error): string {
        return `\`${this.getName(error)}\`: ${error.message}`;
    }

    /**
     * Get the outermost shared name of an error, or its class name where it has none.
     */
    protected getName(error: Error): string {
        return this.getNames(error)[0] ?? this.getClassName(error);
    }

    /**
     * Get the shared names of an error, the outermost first.
     */
    protected getNames(error: Error): readonly string[] {
        return this.names === null ? [this.getClassName(error)] : this.names(error);
    }

    protected getClassName(error: Error): string {
        return error.constructor.name;
    }

    protected getFailure(message: string): Outcome {
        return new Outcome(OutcomeStatus.FAILURE, message);
    }

    protected getDefectOutcome(reason: string): Outcome {
        return new Outcome(OutcomeStatus.DEFECT, `The test itself failed, not the operation: ${reason}`);
    }
}
