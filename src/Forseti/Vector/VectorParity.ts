/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { Checkout } from '../Checkout/Checkout.ts';
import type { Manifest } from '../Manifest/Manifest.ts';
import { Outcome } from '../Outcome/Data/Outcome.ts';
import { OutcomeStatus } from '../Outcome/Enum/OutcomeStatus.ts';
import { VectorDefectException } from '../Throwable/Exception/VectorDefectException.ts';
import { VectorFailureException } from '../Throwable/Exception/VectorFailureException.ts';

export class VectorParity {
    constructor(
        protected readonly checkout: Checkout,
        protected readonly manifest: Manifest,
        protected readonly environment: Readonly<Record<string, string | undefined>> = process.env,
    ) {}

    /**
     * Check that the checkout is at the revision that the manifest pins, with no local change.
     */
    pinnedRevision(): Outcome {
        return this.getOutcome(() =>
            this.comparePinnedRevision(this.manifest.getPinnedRevision(), this.checkout.getRevision()),
        );
    }

    /**
     * Run a check, and turn a throwable of the harness into its outcome.
     */
    protected getOutcome(check: () => Outcome): Outcome {
        try {
            return check();
        } catch (error) {
            if (error instanceof VectorDefectException) {
                return new Outcome(OutcomeStatus.DEFECT, error.message);
            }

            if (error instanceof VectorFailureException) {
                return new Outcome(OutcomeStatus.FAILURE, error.message);
            }

            throw error;
        }
    }

    protected comparePinnedRevision(pinned: string, revision: string | null): Outcome {
        if (revision === null) {
            return new Outcome(
                this.isContinuousIntegration() ? OutcomeStatus.FAILURE : OutcomeStatus.SKIP,
                'The Forseti checkout is not a git checkout of its own, so its revision is unknown',
            );
        }

        if (revision !== pinned) {
            return new Outcome(
                OutcomeStatus.FAILURE,
                `The Forseti checkout is at ${revision}, and parity.json pins ${pinned}`,
            );
        }

        const changes = this.checkout.getChanges();

        return changes.length === 0
            ? new Outcome(OutcomeStatus.PASS)
            : new Outcome(OutcomeStatus.FAILURE, `The Forseti checkout has local changes: ${changes.join(', ')}`);
    }

    protected isContinuousIntegration(): boolean {
        return (this.environment['CI'] ?? '') !== '';
    }
}
