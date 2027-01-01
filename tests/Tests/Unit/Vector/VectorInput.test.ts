/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it, vi } from 'vitest';

import { VectorInput } from '../../../../src/Forseti/Vector/VectorInput.ts';

describe('VectorInput', () => {
    it('reads no object of a class as a map or a list', () => {
        expect(() => VectorInput.map(new Map())).toThrow('The test reads a map, and the vector holds <Map>');
        expect(() => VectorInput.list(new Map())).toThrow('The test reads a list, and the vector holds <Map>');
    });

    it('reads no number that is not finite as an integer', () => {
        expect(() => VectorInput.integer(Infinity)).toThrow('The test reads an integer');
    });

    it('gives a name that maps to null or to undefined', () => {
        expect(VectorInput.name('NONE', { NONE: null })).toBeNull();
        expect(VectorInput.name<unknown>('NONE', { NONE: undefined })).toBeUndefined();
    });

    it('maps no name that only the prototype of the map holds', () => {
        expect(() => VectorInput.name('toString', {})).toThrow('The test maps nothing to the name `toString`');
    });

    it.each([[null], [undefined]])('reads %s as null, with no call of the other read', (value) => {
        const read = vi.fn();

        expect(VectorInput.optional(value, read)).toBeNull();
        expect(read).not.toHaveBeenCalled();
    });
});
