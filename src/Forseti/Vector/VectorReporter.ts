/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { Outcome } from '../Outcome/Data/Outcome.ts';
import { OutcomeStatus } from '../Outcome/Enum/OutcomeStatus.ts';
import { VectorDefectException } from '../Throwable/Exception/VectorDefectException.ts';
import { VectorFailureException } from '../Throwable/Exception/VectorFailureException.ts';
import type { SkipContextContract } from './Contract/SkipContextContract.ts';
import type { VectorCase } from './Data/VectorCase.ts';
import type { VectorLoader } from './VectorLoader.ts';
import type { VectorRunner } from './VectorRunner.ts';

export class VectorReporter {
    constructor(
        protected readonly loader: VectorLoader,
        protected readonly runner: VectorRunner,
    ) {}

    /**
     * Get the cases of one operation, which the test framework runs as one test each.
     */
    provideVectors(operation: string): VectorCase[] {
        return this.loader.getCases(operation);
    }

    /**
     * Check one case against the code of the port.
     *
     * @param context  The context of the running test
     * @param consumer Calls the code with the input, and gives the projected result or a promise of it
     */
    async assertVector(
        vectorCase: VectorCase,
        context: SkipContextContract,
        consumer: (input: unknown) => unknown,
    ): Promise<void> {
        this.assertOutcome(await this.runner.check(vectorCase, consumer), context);
    }

    /**
     * Report an outcome to the test framework.
     *
     * @param context The context of the running test
     */
    assertOutcome(outcome: Outcome, context: SkipContextContract): void {
        switch (outcome.status) {
            case OutcomeStatus.PASS:
                return;
            case OutcomeStatus.GAP:
            case OutcomeStatus.SKIP:
                context.skip(outcome.message);

                return;
            case OutcomeStatus.FAILURE:
                throw new VectorFailureException(outcome.message);
            case OutcomeStatus.DEFECT:
                throw new VectorDefectException(outcome.message);
        }
    }
}
