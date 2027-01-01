/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { mkdirSync, realpathSync, symlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { VectorDefectException } from '../../../../src/Forseti/Throwable/Exception/VectorDefectException.ts';
import { CodeTrees } from '../../../../src/Forseti/Vector/CodeTrees.ts';
import { SampleErrorFixture } from '../../Fixtures/Source/SampleErrorFixture.ts';
import { TemporaryDirectoryFixture } from '../../Fixtures/TemporaryDirectoryFixture.ts';

const SOURCE = resolve(import.meta.dirname, '../../Fixtures/Source');
const ROOT = resolve(import.meta.dirname, '../../../..');

function createError(message: string, ...frames: string[]): Error {
    const error = new Error(message);

    error.stack = [`Error: ${message}`, ...frames.map((frame) => `    at ${frame}`)].join('\n');

    return error;
}

describe('CodeTrees', () => {
    let directory: TemporaryDirectoryFixture;

    beforeEach(() => {
        directory = new TemporaryDirectoryFixture();
    });

    afterEach(() => {
        directory.remove();
    });

    it.each([
        ['the source tree', SOURCE, [import.meta.dirname], false],
        ['the second test tree', import.meta.dirname, [import.meta.dirname, SOURCE], true],
        ['both trees', SOURCE, [SOURCE], true],
        ['no tree', join(ROOT, '.github/workflows'), [], null],
    ])('reads the first frame in %s', (_, source, tests, raised) => {
        expect(new CodeTrees(source, tests).isRaisedByTests(SampleErrorFixture.get())).toBe(raised);
    });

    it.each([
        ['a function', (path: string) => `read (${path}:1:2)`],
        ['no function', (path: string) => `${path}:1:2`],
        ['a constructor', (path: string) => `new Reader (${path}:1:2)`],
        ['a method with another name', (path: string) => `Object.read [as get] (${path}:1:2)`],
        ['a function that waited', (path: string) => `async read (${path}:1:2)`],
        ['no function that waited', (path: string) => `async ${path}:1:2`],
        ['a file URL', (path: string) => `read (${pathToFileURL(path).href}:1:2)`],
    ])('reads a frame with %s', (_, write) => {
        mkdirSync(join(directory.path, 'a (b) c'));

        const path = join(realpathSync(directory.path), 'a (b) c');
        const error = createError('a', 'JSON.parse (<anonymous>)', 'run (node:fs:1:2)', write(join(path, 'd e.ts')));

        expect(new CodeTrees(path, []).isRaisedByTests(error)).toBe(false);
    });

    it('reads no frame in the message', () => {
        const source = join(SOURCE, 'a.ts');
        const test = join(import.meta.dirname, 'a.ts');
        const error = createError(`a\n    at ${test}:1:2\n    at $&`, `${source}:1:2`);

        expect(new CodeTrees(SOURCE, [import.meta.dirname]).isRaisedByTests(error)).toBe(false);
    });

    it('knows no tree for an error with no stack', () => {
        const error = new Error('a');

        delete error.stack;

        expect(new CodeTrees(SOURCE, [import.meta.dirname]).isRaisedByTests(error)).toBeNull();
    });

    it('takes a directory whose name starts the same as another tree', () => {
        mkdirSync(join(directory.path, 'a'));

        const error = createError('a', `${join(realpathSync(directory.path), 'ab/one.ts')}:1:2`);

        expect(new CodeTrees(join(directory.path, 'a'), []).isRaisedByTests(error)).toBeNull();
    });

    it('gives a frame of the harness to no tree', () => {
        const harness = join(ROOT, 'src');
        const error = createError('a', `${join(harness, 'Forseti/Vector/VectorLoader.ts')}:1:2`);

        expect(new CodeTrees(harness, [harness]).isRaisedByTests(error)).toBeNull();
    });

    it('reads the caller of the harness, but not one that waits for it', () => {
        const harness = join(ROOT, 'src/Forseti/Vector/VectorInput.ts');
        const test = join(import.meta.dirname, 'a.ts');
        const trees = new CodeTrees(SOURCE, [import.meta.dirname]);

        expect(trees.isRaisedByTests(createError('a', `${harness}:1:2`, `${test}:1:2`))).toBe(true);
        expect(trees.isRaisedByTests(createError('a', `async ${harness}:1:2`, `async ${test}:1:2`))).toBeNull();
    });

    it('follows a symbolic link', () => {
        const link = join(directory.path, 'source');

        symlinkSync(SOURCE, link);

        expect(new CodeTrees(link, []).isRaisedByTests(SampleErrorFixture.get())).toBe(false);
    });

    it('rejects a directory that does not exist', () => {
        const path = join(directory.path, 'absent');

        expect(() => new CodeTrees(SOURCE, [path])).toThrow(
            new VectorDefectException(`Cannot read \`${path}\`: it is not a readable directory`),
        );
    });
});
