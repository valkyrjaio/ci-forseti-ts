/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { Checkout } from '../../../../src/Forseti/Checkout/Checkout.ts';
import { Manifest } from '../../../../src/Forseti/Manifest/Manifest.ts';
import type { Outcome } from '../../../../src/Forseti/Outcome/Data/Outcome.ts';
import { VectorParity } from '../../../../src/Forseti/Vector/VectorParity.ts';
import { HarnessVectorFixture } from '../../Fixtures/HarnessVectorFixture.ts';

interface ParityInput {
    check: string;
    checkout: string;
    manifest: string;
    component?: string;
    consumed?: string[];
}

const cases = HarnessVectorFixture.provide<ParityInput, { status: string; messageContains: string[] }>('parity');

function check(input: ParityInput): Outcome {
    const parity = new VectorParity(
        new Checkout(HarnessVectorFixture.getPath(`checkouts/${input.checkout}`)),
        new Manifest(HarnessVectorFixture.getPath(`manifests/${input.manifest}.json`)),
    );

    switch (input.check) {
        case 'known-components':
            return parity.knownComponents();
        case 'known-adapters':
            return parity.knownAdapters();
        case 'consumers':
            return parity.consumers(input.component ?? '', input.consumed ?? []);
        default:
            throw new Error(`Unknown check \`${input.check}\``);
    }
}

describe('parity', () => {
    it.each(cases)('$id', ({ input, expect: expected }) => {
        const outcome = check(input);

        expect(outcome.status, outcome.message).toBe(expected.status);

        for (const text of expected.messageContains) {
            expect(outcome.message).toContain(text);
        }
    });
});
