/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { Checkout } from '../../../../src/Forseti/Checkout/Checkout.ts';
import { Manifest } from '../../../../src/Forseti/Manifest/Manifest.ts';
import { TemporaryCopy } from '../../../../src/Forseti/Support/TemporaryCopy.ts';
import { VectorDefectException } from '../../../../src/Forseti/Throwable/Exception/VectorDefectException.ts';
import type { VectorCase } from '../../../../src/Forseti/Vector/Data/VectorCase.ts';
import { VectorLoader } from '../../../../src/Forseti/Vector/VectorLoader.ts';
import { HarnessVectorFixture } from '../../Fixtures/HarnessVectorFixture.ts';

const cases = HarnessVectorFixture.provide<
    { checkout: string; manifest: string; operation: string },
    { status: string; cases?: Record<string, unknown>[]; messageContains?: string[] }
>('load-cases');

/**
 * Replace each `copyOf` of an expected input with the path of the copy, after a check of the copy.
 */
function replaceCopies(expected: unknown, actual: unknown, fixtures: string, copies: Set<unknown>): unknown {
    if (Array.isArray(expected)) {
        return expected.map((value, index) => replaceCopies(value, (actual as unknown[])[index], fixtures, copies));
    }

    if (typeof expected !== 'object' || expected === null) {
        return expected;
    }

    if (!('copyOf' in expected)) {
        return Object.fromEntries(
            Object.entries(expected).map(([key, value]) => [
                key,
                replaceCopies(value, (actual as Record<string, unknown>)[key], fixtures, copies),
            ]),
        );
    }

    const source = join(fixtures, String(expected.copyOf));
    const copy = String(actual);

    expect(readFileSync(copy)).toStrictEqual(readFileSync(source));
    expect(basename(copy)).toBe(basename(source));
    expect(copy).not.toBe(source);
    expect(copies).not.toContain(copy);

    copies.add(copy);

    return copy;
}

function project(vectorCase: VectorCase): Record<string, unknown> {
    const { id, component, input, expect: expected, throws, fails, message, compare, declared } = vectorCase;
    const outcome = fails
        ? { fails }
        : throws === null
          ? { expect: expected }
          : message === null
            ? { throws }
            : { throws, message };

    return { id, component, input, ...outcome, compare, declared };
}

describe('load-cases', () => {
    afterEach(() => {
        TemporaryCopy.removeAll();
    });

    it.each(cases)('$id', ({ input, expect: expected }) => {
        const checkout = HarnessVectorFixture.getPath(`checkouts/${input.checkout}`);
        const loader = new VectorLoader(
            new Checkout(checkout),
            new Manifest(HarnessVectorFixture.getPath(`manifests/${input.manifest}.json`)),
        );
        const load = (): VectorCase[] => loader.getCases(input.operation);

        if (expected.status === 'defect') {
            expect(load).toThrow(VectorDefectException);

            for (const text of expected.messageContains ?? []) {
                expect(load).toThrow(text);
            }

            return;
        }

        const copies = new Set<unknown>();
        const loaded = load();

        expect(expected.status).toBe('pass');
        expect(loaded.map(project)).toStrictEqual(
            expected.cases?.map((row, index) => ({
                ...row,
                input: replaceCopies(
                    row['input'] ?? null,
                    loaded[index]?.input,
                    join(checkout, 'component', String(row['component']), 'fixtures'),
                    copies,
                ),
            })),
        );
    });
});
