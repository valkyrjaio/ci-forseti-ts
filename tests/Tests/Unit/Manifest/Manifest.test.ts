/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { Manifest } from '../../../../src/Forseti/Manifest/Manifest.ts';
import { VectorDefectException } from '../../../../src/Forseti/Throwable/Exception/VectorDefectException.ts';
import { HarnessVectorFixture } from '../../Fixtures/HarnessVectorFixture.ts';
import { TemporaryDirectoryFixture } from '../../Fixtures/TemporaryDirectoryFixture.ts';

const PIN = '0123456789abcdef0123456789abcdef01234567';

describe('Manifest', () => {
    let directory: TemporaryDirectoryFixture;

    beforeEach(() => {
        directory = new TemporaryDirectoryFixture();
    });

    afterEach(() => {
        directory.remove();
    });

    it('reads every key', () => {
        const manifest = new Manifest(HarnessVectorFixture.getPath('manifests/every-key.json'));

        expect(manifest.getPinnedRevision()).toBe(PIN);
        expect(manifest.getDeclaredComponents()).toStrictEqual(['sample']);
        expect(manifest.getDeclaredAdapters('sample')).toStrictEqual(['disk']);
        expect(manifest.getComponentsWithAdapters()).toStrictEqual(['sample']);
        expect(manifest.getDeclaredAdapters('other')).toStrictEqual([]);
        expect(manifest.getDeclaredAdapters('constructor')).toStrictEqual([]);
        expect(manifest.getUnbuiltProviders()).toStrictEqual(['view']);
    });

    it('accepts a manifest with no optional key', () => {
        const manifest = new Manifest(HarnessVectorFixture.getPath('manifests/undeclared-adapter.json'));

        expect(manifest.getComponentsWithAdapters()).toStrictEqual([]);
        expect(manifest.getDeclaredAdapters('sample')).toStrictEqual([]);
        expect(manifest.getUnbuiltProviders()).toStrictEqual([]);
    });

    it('accepts the manifest of this package', () => {
        const manifest = new Manifest(fileURLToPath(new URL('../../../../parity.json', import.meta.url)));

        expect(manifest.getPinnedRevision()).not.toBe('');
    });

    it('reads the file once', () => {
        const path = directory.write('parity.json', { vectors: PIN, components: ['sample'] });
        const manifest = new Manifest(path);

        expect(manifest.getDeclaredComponents()).toStrictEqual(['sample']);

        rmSync(path);

        expect(manifest.getDeclaredComponents()).toStrictEqual(['sample']);
    });

    it.each([
        ['a pin with a line break', { vectors: `${PIN}\n`, components: [] }, '`vectors` must be a full commit SHA'],
        ['a component that is no name', { vectors: PIN, components: [1] }, '`components` must be a list of names'],
        ['a map of components', { vectors: PIN, components: { a: 'b' } }, '`components` must be a list of names'],
        [
            'null adapters',
            { vectors: PIN, components: [], adapters: null },
            '`adapters` must map each component to a list of names',
        ],
        [
            'a list of adapters',
            { vectors: PIN, components: [], adapters: [['disk']] },
            '`adapters` must map each component to a list of names',
        ],
        [
            'an adapter that is no name',
            { vectors: PIN, components: [], adapters: { sample: [1] } },
            '`adapters` must map each component to a list of names',
        ],
        [
            'null unbuilt providers',
            { vectors: PIN, components: [], unbuiltProviders: null },
            '`unbuiltProviders` must be a list of names',
        ],
        ['an unknown key before the pin', { pin: 'a' }, 'it holds the unknown key `pin`'],
    ])('rejects %s', (_, content, message) => {
        const manifest = new Manifest(directory.write('parity.json', content));

        expect(() => manifest.getPinnedRevision()).toThrow(
            new VectorDefectException(`parity.json is not valid: ${message}`),
        );
    });

    it('lets a subclass allow another key', () => {
        class ManifestChild extends Manifest {
            protected static override readonly KEYS = [...Manifest.KEYS, 'port'];
        }

        const path = directory.write('parity.json', { vectors: PIN, components: [], port: 'sample' });

        expect(new ManifestChild(path).getPinnedRevision()).toBe(PIN);
    });
});
