/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ObjectCopy } from '../../../../src/Forseti/Support/ObjectCopy.ts';

class Sample {
    constructor(
        readonly first: number,
        readonly second: number,
    ) {}
}

class SampleChild extends Sample {
    third = 3;
}

describe('ObjectCopy', () => {
    it('keeps the class and the other properties', () => {
        const object = new SampleChild(1, 2);
        const expected = new SampleChild(1, 4);

        expect(ObjectCopy.create(object, { second: 4 })).toStrictEqual(expected);
        expect(object.second).toBe(2);
    });
});
