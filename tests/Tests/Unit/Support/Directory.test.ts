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
import { VectorDefectException } from '../../../../src/Forseti/Throwable/Exception/VectorDefectException.ts';
import { TemporaryDirectoryFixture } from '../../Fixtures/TemporaryDirectoryFixture.ts';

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

    it('gives the names in the order of their code points', () => {
        const directory = new TemporaryDirectoryFixture();

        try {
            for (const name of ['\u{1F600}', '\uFF61', 'c', 'B', '.a']) {
                directory.write(name, 1);
            }

            expect(Directory.getNames(directory.path)).toStrictEqual(['.a', 'B', 'c', '\uFF61', '\u{1F600}']);
        } finally {
            directory.remove();
        }
    });

    it('rejects a path that is no directory', () => {
        expect(() => Directory.getNames(FILE)).toThrow(
            new VectorDefectException(`Cannot read \`${FILE}\`: it is not a readable directory`),
        );
    });
});
