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
import { CodePointOrder } from '../Support/CodePointOrder.ts';
import { VectorDefectException } from '../Throwable/Exception/VectorDefectException.ts';
import { VectorFailureException } from '../Throwable/Exception/VectorFailureException.ts';
import { VectorLoader } from './VectorLoader.ts';

export class VectorParity {
    protected readonly loader: VectorLoader;

    constructor(
        protected readonly checkout: Checkout,
        protected readonly manifest: Manifest,
        protected readonly environment: Readonly<Record<string, string | undefined>> = process.env,
    ) {
        this.loader = new VectorLoader(checkout, manifest);
    }

    /**
     * Check that the checkout is at the revision that the manifest pins, with no local change.
     */
    pinnedRevision(): Outcome {
        return this.getOutcome(() =>
            this.comparePinnedRevision(this.manifest.getPinnedRevision(), this.checkout.getRevision()),
        );
    }

    /**
     * Check that Forseti has vectors for each component that the manifest declares.
     */
    knownComponents(): Outcome {
        return this.getOutcome(() => {
            const known = this.loader.getKnownComponents();
            const missing = this.manifest.getDeclaredComponents().filter((component) => !known.includes(component));

            return this.getOutcomeOfMissing('No vectors exist for the components: ', missing);
        });
    }

    /**
     * Check that a vector file names each adapter that the manifest declares.
     */
    knownAdapters(): Outcome {
        return this.getOutcome(() =>
            this.getOutcomeOfMissing('No vectors exist for the adapters: ', this.loader.getUnknownAdapters()),
        );
    }

    /**
     * Check that the tests consume each operation of a component.
     *
     * @param consumed The operations that the tests consume
     */
    consumers(component: string, consumed: readonly string[]): Outcome {
        return this.getOutcome(() => {
            const missing = this.loader.getOperations(component).filter((operation) => !consumed.includes(operation));
            const outcome = this.getOutcomeOfMissing('No test consumes: ', missing);

            if (this.manifest.getDeclaredComponents().includes(component)) {
                return outcome;
            }

            return new Outcome(
                OutcomeStatus.GAP,
                `Gap: parity.json does not declare the component \`${component}\`. ${outcome.message}`.trimEnd(),
            );
        });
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

    /**
     * Get a failure that lists the missing names in order, or a pass when no name is missing.
     */
    protected getOutcomeOfMissing(message: string, missing: readonly string[]): Outcome {
        return missing.length === 0
            ? new Outcome(OutcomeStatus.PASS)
            : new Outcome(OutcomeStatus.FAILURE, message + CodePointOrder.sort(missing).join(', '));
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
