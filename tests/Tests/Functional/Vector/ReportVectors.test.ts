/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { join } from 'node:path';

import { afterAll, describe, expect, it, vi } from 'vitest';

import { Checkout } from '../../../../src/Forseti/Checkout/Checkout.ts';
import { Manifest } from '../../../../src/Forseti/Manifest/Manifest.ts';
import { Outcome } from '../../../../src/Forseti/Outcome/Data/Outcome.ts';
import { OutcomeStatus } from '../../../../src/Forseti/Outcome/Enum/OutcomeStatus.ts';
import { TemporaryCopy } from '../../../../src/Forseti/Support/TemporaryCopy.ts';
import { VectorDefectException } from '../../../../src/Forseti/Throwable/Exception/VectorDefectException.ts';
import { VectorFailureException } from '../../../../src/Forseti/Throwable/Exception/VectorFailureException.ts';
import { CodeTrees } from '../../../../src/Forseti/Vector/CodeTrees.ts';
import { VectorInput } from '../../../../src/Forseti/Vector/VectorInput.ts';
import { VectorLoader } from '../../../../src/Forseti/Vector/VectorLoader.ts';
import { VectorReporter } from '../../../../src/Forseti/Vector/VectorReporter.ts';
import { HarnessVectorFixture } from '../../Fixtures/HarnessVectorFixture.ts';
import { SampleFixture } from '../../Fixtures/SampleFixture.ts';

const reporter = new VectorReporter(
    new VectorLoader(
        new Checkout(HarnessVectorFixture.getPath('checkouts/valid')),
        new Manifest(HarnessVectorFixture.getPath('manifests/declared.json')),
    ),
    SampleFixture.getRunner(new CodeTrees(join(import.meta.dirname, '../../Fixtures/Source'), [import.meta.dirname])),
);

function greet(name: string): string | null {
    switch (name) {
        case '':
            return null;
        case ' ':
            throw SampleFixture.getError('SampleFirstException', 'The name is unknown.');
        case 'nobody':
        case 'refused':
            throw SampleFixture.getError('SampleFirstException');
        default:
            return `Hello, ${name}`;
    }
}

describe('VectorReporter', () => {
    afterAll(() => {
        TemporaryCopy.removeAll();
    });

    it.for(reporter.provideVectors('sample.greeter.greet'))('greet: $id', async (vectorCase, context) => {
        await reporter.assertVector(vectorCase, context, (input) => greet(VectorInput.string(input)));
    });

    it('fails a case with a wrong result', async ({ skip }) => {
        const vectorCase = SampleFixture.getCase({ declared: true, case: { expect: 'Hello' } });

        await expect(reporter.assertVector(vectorCase, { skip }, () => 'Bye')).rejects.toThrow(
            new VectorFailureException('Expected: "Hello". Actual: "Bye"'),
        );
    });

    it.each([
        ['a failure', OutcomeStatus.FAILURE, VectorFailureException],
        ['a defect', OutcomeStatus.DEFECT, VectorDefectException],
    ])('fails the test for %s', (_, status, type) => {
        const skip = vi.fn();

        expect(() => {
            reporter.assertOutcome(new Outcome(status, 'The reason'), { skip });
        }).toThrow(new type('The reason'));
        expect(skip).not.toHaveBeenCalled();
    });

    it.each([
        ['a gap', OutcomeStatus.GAP],
        ['a skip', OutcomeStatus.SKIP],
    ])('skips the test for %s', (_, status) => {
        const skip = vi.fn();

        reporter.assertOutcome(new Outcome(status, 'The reason'), { skip });

        expect(skip).toHaveBeenCalledExactlyOnceWith('The reason');
    });

    it('accepts a pass', () => {
        const skip = vi.fn();

        reporter.assertOutcome(new Outcome(OutcomeStatus.PASS), { skip });

        expect(skip).not.toHaveBeenCalled();
    });
});
