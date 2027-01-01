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
import { TemporaryDirectoryFixture } from '../../Fixtures/TemporaryDirectoryFixture.ts';

const CHECKOUT = new Checkout(HarnessVectorFixture.getPath('checkouts/valid'));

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

    it('reports an undeclared component with every consumer as a gap with no list', () => {
        const outcome = createParity('undeclared', CHECKOUT).consumers('sample', [
            'sample.disk.write',
            'sample.greeter.describe',
            'sample.greeter.greet',
            'sample.greeter.read',
        ]);

        expect(outcome).toStrictEqual(
            new Outcome(OutcomeStatus.GAP, 'Gap: parity.json does not declare the component `sample`.'),
        );
    });

    it('reports an undeclared component with no vectors as a defect', () => {
        const outcome = createParity('undeclared', CHECKOUT).consumers('absent', []);

        expect(outcome.status).toBe(OutcomeStatus.DEFECT);
        expect(outcome.message).toMatch(/\/component\/absent\/vectors`: it is not a readable directory$/);
    });

    it('reports each missing name in order', () => {
        const directory = new TemporaryDirectoryFixture();

        try {
            const manifest = directory.write('parity.json', {
                vectors: 'a'.repeat(40),
                components: ['b', 'sample', 'a'],
                adapters: { sample: ['disk'], absent: ['b', 'a'] },
            });
            const parity = new VectorParity(CHECKOUT, new Manifest(manifest));

            expect(parity.knownAdapters()).toStrictEqual(
                new Outcome(OutcomeStatus.FAILURE, 'No vectors exist for the adapters: absent.a, absent.b'),
            );
            expect(parity.knownComponents()).toStrictEqual(
                new Outcome(OutcomeStatus.FAILURE, 'No vectors exist for the components: a, b'),
            );
        } finally {
            directory.remove();
        }
    });
});
