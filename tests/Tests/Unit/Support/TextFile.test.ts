/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { TextFile } from '../../../../src/Forseti/Support/TextFile.ts';
import { VectorDefectException } from '../../../../src/Forseti/Throwable/Exception/VectorDefectException.ts';
import { TemporaryDirectoryFixture } from '../../Fixtures/TemporaryDirectoryFixture.ts';

describe('TextFile', () => {
    let directory: TemporaryDirectoryFixture;

    beforeEach(() => {
        directory = new TemporaryDirectoryFixture();
    });

    afterEach(() => {
        directory.remove();
    });

    it('reads a file as UTF-8', () => {
        directory.writeContent('a.ts', 'é\n');

        expect(TextFile.read(join(directory.path, 'a.ts'))).toBe('é\n');
    });

    it('rejects a file that cannot be read', () => {
        const path = join(directory.path, 'absent.ts');

        expect(() => TextFile.read(path)).toThrow(
            new VectorDefectException(`Cannot read \`${path}\`: it is not a readable file`),
        );
    });
});
