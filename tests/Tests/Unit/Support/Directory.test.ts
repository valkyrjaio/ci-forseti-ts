/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { Directory } from '../../../../src/Forseti/Support/Directory.ts';

const FILE = fileURLToPath(import.meta.url);

describe('Directory', () => {
    it.each([
        ['a directory', fileURLToPath(new URL('.', import.meta.url)), true],
        ['a file', FILE, false],
        ['a missing path', '/absent', false],
        ['a path below a file', `${FILE}/a`, false],
    ])('tells %s', (_, path, exists) => {
        expect(Directory.exists(path)).toBe(exists);
    });
});
