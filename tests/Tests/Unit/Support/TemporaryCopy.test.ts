/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import { TemporaryCopy } from '../../../../src/Forseti/Support/TemporaryCopy.ts';
import { VectorDefectException } from '../../../../src/Forseti/Throwable/Exception/VectorDefectException.ts';
import { TemporaryDirectoryFixture } from '../../Fixtures/TemporaryDirectoryFixture.ts';

const FILE = fileURLToPath(import.meta.url);

describe('TemporaryCopy', () => {
    afterEach(() => {
        TemporaryCopy.removeAll();
    });

    it('gives each copy a directory of its own', () => {
        const first = TemporaryCopy.create(FILE, tmpdir());
        const second = TemporaryCopy.create(FILE, tmpdir());

        expect(readFileSync(first)).toStrictEqual(readFileSync(FILE));
        expect(readFileSync(second)).toStrictEqual(readFileSync(FILE));
        expect(dirname(first)).not.toBe(dirname(second));
        expect(statSync(dirname(first)).mode & 0o777).toBe(0o700);
    });

    it('removes the directory and the files beside the copy', () => {
        const outside = new TemporaryDirectoryFixture();
        const kept = outside.write('kept.json', 1);
        const copy = TemporaryCopy.create(FILE, tmpdir());

        writeFileSync(join(dirname(copy), '.beside'), '');
        mkdirSync(join(dirname(copy), 'nested'));
        writeFileSync(join(dirname(copy), 'nested', 'file'), '');
        symlinkSync(outside.path, join(dirname(copy), 'link'));

        TemporaryCopy.removeAll();

        expect(existsSync(dirname(copy))).toBe(false);
        expect(existsSync(kept)).toBe(true);

        outside.remove();
    });

    it('removes every copy', () => {
        const copies = [TemporaryCopy.create(FILE, tmpdir()), TemporaryCopy.create(FILE, tmpdir())];

        TemporaryCopy.removeAll();

        expect(copies.filter((copy) => existsSync(dirname(copy)))).toStrictEqual([]);

        const next = TemporaryCopy.create(FILE, tmpdir());

        TemporaryCopy.removeAll();

        expect(existsSync(dirname(next))).toBe(false);
    });

    it('removes a directory with no permissions', () => {
        const copy = TemporaryCopy.create(FILE, tmpdir());
        const locked = join(dirname(copy), 'locked');

        mkdirSync(locked);
        writeFileSync(join(locked, 'file'), '');
        chmodSync(locked, 0);
        chmodSync(dirname(copy), 0);

        TemporaryCopy.removeAll();

        expect(existsSync(dirname(copy))).toBe(false);
    });

    it('accepts a copy and a directory that a test removed', () => {
        const copy = TemporaryCopy.create(FILE, tmpdir());
        const other = TemporaryCopy.create(FILE, tmpdir());
        const last = TemporaryCopy.create(FILE, tmpdir());

        rmSync(copy);
        rmSync(dirname(other), { recursive: true });

        TemporaryCopy.removeAll();

        expect(existsSync(dirname(copy))).toBe(false);
        expect(existsSync(dirname(last))).toBe(false);
    });

    it('rejects a parent that does not exist', () => {
        expect(() => TemporaryCopy.create(FILE, '/absent')).toThrow(
            new VectorDefectException('Cannot create the directory `/absent/valkyrja-vector-`'),
        );
    });

    it('rejects a source that is not a file', () => {
        expect(() => TemporaryCopy.create(dirname(FILE), tmpdir())).toThrow(`Cannot copy \`${dirname(FILE)}\` to \``);
    });
});
