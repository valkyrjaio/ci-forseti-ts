/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { tmpdir } from 'node:os';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { Checkout } from '../../../../src/Forseti/Checkout/Checkout.ts';
import { Manifest } from '../../../../src/Forseti/Manifest/Manifest.ts';
import { Outcome } from '../../../../src/Forseti/Outcome/Data/Outcome.ts';
import { OutcomeStatus } from '../../../../src/Forseti/Outcome/Enum/OutcomeStatus.ts';
import { VectorParity } from '../../../../src/Forseti/Vector/VectorParity.ts';
import { HarnessVectorFixture } from '../../Fixtures/HarnessVectorFixture.ts';

describe('VectorParity', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
    });

    function createParity(manifest: string, checkout: Checkout): VectorParity {
        return new VectorParity(checkout, new Manifest(HarnessVectorFixture.getPath(`manifests/${manifest}.json`)));
    }

    it('reports a broken manifest as a defect, for a plain copy too', () => {
        expect(createParity('no-pin', new Checkout(tmpdir())).pinnedRevision()).toStrictEqual(
            new Outcome(OutcomeStatus.DEFECT, 'parity.json is not valid: `vectors` must be a full commit SHA'),
        );
    });

    it('reads from the process whether the check runs in continuous integration', () => {
        const parity = createParity('declared', new Checkout(tmpdir()));

        vi.stubEnv('CI', 'true');

        expect(parity.pinnedRevision().status).toBe(OutcomeStatus.FAILURE);

        vi.stubEnv('CI', undefined);

        expect(parity.pinnedRevision().status).toBe(OutcomeStatus.SKIP);
    });

    it('throws an error that is not of the harness', () => {
        class BrokenCheckout extends Checkout {
            override getRevision(): never {
                throw new TypeError('The code is wrong');
            }
        }

        expect(() => createParity('declared', new BrokenCheckout('/')).pinnedRevision()).toThrow(TypeError);
    });
});
