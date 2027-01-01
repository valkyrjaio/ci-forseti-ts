/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { chmodSync } from 'node:fs';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { JsonFile } from '../../../../src/Forseti/Support/JsonFile.ts';
import { VectorDefectException } from '../../../../src/Forseti/Throwable/Exception/VectorDefectException.ts';
import { TemporaryDirectoryFixture } from '../../Fixtures/TemporaryDirectoryFixture.ts';

describe('JsonFile', () => {
    let directory: TemporaryDirectoryFixture;

    beforeEach(() => {
        directory = new TemporaryDirectoryFixture();
    });

    afterEach(() => {
        directory.remove();
    });

    it.each([
        ['a map', '\n {"a": {"b": [1, 2.5]}}', { a: { b: [1, 2.5] } }],
        ['an empty map', '{}', {}],
    ])('reads %s', (_, content, map) => {
        expect(JsonFile.readMap(directory.writeContent('a.json', content))).toStrictEqual(map);
    });

    it.each([
        ['no JSON', '{', ''],
        ['a byte order mark', '\uFEFF{}', ''],
        ['a byte that is no UTF-8', Uint8Array.of(0x7b, 0x22, 0xff, 0x22, 0x3a, 0x31, 0x7d), ''],
        ['a list', '[1]', 'it holds no map'],
        ['a text', '"{"', 'it holds no map'],
        ['null', 'null', 'it holds no map'],
    ])('rejects %s', (_, content, reason) => {
        const path = directory.writeContent('a.json', content);

        expect(() => JsonFile.readMap(path)).toThrow(VectorDefectException);
        expect(() => JsonFile.readMap(path)).toThrow(`Cannot read \`${path}\`: ${reason}`);
    });

    it.skipIf(process.getuid?.() === 0)('rejects a file with no read permission', () => {
        const path = directory.write('a.json', {});

        chmodSync(path, 0);

        expect(() => JsonFile.readMap(path)).toThrow(
            new VectorDefectException(`Cannot read \`${path}\`: it is not a readable file`),
        );
    });

    it('rejects a missing file', () => {
        expect(() => JsonFile.readMap('/absent.json')).toThrow(
            new VectorDefectException('Cannot read `/absent.json`: it is not a readable file'),
        );
    });
});
