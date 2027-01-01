/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { Checkout } from '../../../../src/Forseti/Checkout/Checkout.ts';
import { HarnessVectorFixture } from '../../Fixtures/HarnessVectorFixture.ts';

describe('Checkout', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it('reads the environment of the process by default', () => {
        const path = HarnessVectorFixture.getPath('checkouts/valid');

        vi.stubEnv('VALKYRJA_VECTORS_PATH', path);

        expect(Checkout.fromEnvironment().path).toBe(path);
    });
});
