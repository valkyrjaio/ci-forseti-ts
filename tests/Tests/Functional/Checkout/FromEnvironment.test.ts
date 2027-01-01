/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { Checkout } from '../../../../src/Forseti/Checkout/Checkout.ts';
import { VectorDefectException } from '../../../../src/Forseti/Throwable/Exception/VectorDefectException.ts';
import { HarnessVectorFixture } from '../../Fixtures/HarnessVectorFixture.ts';

const cases = HarnessVectorFixture.provide<{ path: string | null }, { status: string; messageContains: string[] }>(
    'from-environment',
);

describe('from-environment', () => {
    it.each(cases)('$id', ({ input, expect: expected }) => {
        const path = input.path === null || input.path === '' ? input.path : HarnessVectorFixture.getPath(input.path);
        const read = (): Checkout => Checkout.fromEnvironment(path === null ? {} : { VALKYRJA_VECTORS_PATH: path });

        if (expected.status === 'pass') {
            expect(read().path).toBe(path);

            return;
        }

        expect(expected.status).toBe('defect');
        expect(read).toThrow(VectorDefectException);

        for (const text of expected.messageContains) {
            expect(read).toThrow(text);
        }
    });
});
