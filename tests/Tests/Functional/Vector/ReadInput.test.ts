/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { VectorDefectException } from '../../../../src/Forseti/Throwable/Exception/VectorDefectException.ts';
import { VectorInput } from '../../../../src/Forseti/Vector/VectorInput.ts';
import { HarnessVectorFixture } from '../../Fixtures/HarnessVectorFixture.ts';

interface ReadInput {
    read: string;
    value: unknown;
    of?: string;
    names?: Record<string, string>;
}

const cases = HarnessVectorFixture.provide<
    ReadInput,
    { status: 'pass'; result: unknown } | { status: 'defect'; messageContains: string[] }
>('read-input');

function read(name: string, input: ReadInput): unknown {
    switch (name) {
        case 'map':
            return VectorInput.map(input.value);
        case 'list':
            return VectorInput.list(input.value);
        case 'string':
            return VectorInput.string(input.value);
        case 'integer':
            return VectorInput.integer(input.value);
        case 'number':
            return VectorInput.number(input.value);
        case 'boolean':
            return VectorInput.boolean(input.value);
        case 'name':
            return VectorInput.name(input.value, input.names ?? {});
        case 'optional':
            return VectorInput.optional(input.value, (value) => read(input.of ?? '', { ...input, value }));
        default:
            throw new Error(`Unknown read \`${name}\``);
    }
}

describe('read-input', () => {
    it.each(cases)('$id', ({ input, expect: expected }) => {
        if (expected.status === 'pass') {
            expect(read(input.read, input)).toStrictEqual(expected.result);

            return;
        }

        expect(() => read(input.read, input)).toThrow(VectorDefectException);

        for (const text of expected.messageContains) {
            expect(() => read(input.read, input)).toThrow(text);
        }
    });
});
