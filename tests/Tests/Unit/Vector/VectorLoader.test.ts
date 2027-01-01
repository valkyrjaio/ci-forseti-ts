/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { Checkout } from '../../../../src/Forseti/Checkout/Checkout.ts';
import { Manifest } from '../../../../src/Forseti/Manifest/Manifest.ts';
import { VectorDefectException } from '../../../../src/Forseti/Throwable/Exception/VectorDefectException.ts';
import { VectorLoader } from '../../../../src/Forseti/Vector/VectorLoader.ts';
import { HarnessVectorFixture } from '../../Fixtures/HarnessVectorFixture.ts';
import { TemporaryDirectoryFixture } from '../../Fixtures/TemporaryDirectoryFixture.ts';

const CHECKOUT = HarnessVectorFixture.getPath('checkouts/valid');
const SEND = 'component/mail/vectors/send.json';

describe('VectorLoader', () => {
    let directory: TemporaryDirectoryFixture;

    beforeEach(() => {
        directory = new TemporaryDirectoryFixture();
    });

    afterEach(() => {
        directory.remove();
    });

    /**
     * @param manifest The manifest without its pin
     */
    function getLoader(manifest: Record<string, unknown>, checkout: string): VectorLoader {
        const content = { vectors: '0123456789abcdef0123456789abcdef01234567', ...manifest };

        return new VectorLoader(new Checkout(checkout), new Manifest(directory.write('parity.json', content)));
    }

    it('declares a case only when its own component is declared', () => {
        const loader = getLoader({ components: ['other'], adapters: { sample: ['disk'] } }, CHECKOUT);

        expect(loader.getCases('sample.disk.write')[0]?.declared).toBe(false);
    });

    it('rejects an adapter that another component declares', () => {
        const loader = getLoader({ components: ['sample'], adapters: { other: ['disk'] } }, CHECKOUT);

        expect(() => loader.getCases('sample.disk.write')).toThrow('parity.json does not declare it for `sample`');
    });

    it('checks the adapter before the fixtures', () => {
        directory.write(SEND, {
            operation: 'mail.send',
            adapter: 'smtp',
            cases: [{ id: 'a', input: { fixture: 'absent' }, expect: 1 }],
        });

        expect(() => getLoader({ components: [] }, directory.path).getCases('mail.send')).toThrow(
            'needs the adapter `smtp`',
        );
    });

    it('accepts a declared adapter of any component', () => {
        directory.write(SEND, { operation: 'mail.send', adapter: 'smtp', cases: [{ id: 'a', expect: 1 }] });

        const loader = getLoader({ components: [], adapters: { mail: ['smtp'] } }, directory.path);

        expect(loader.getCases('mail.send')[0]?.component).toBe('mail');
    });

    it('checks the manifest before the operation', () => {
        expect(() => getLoader({ components: null }, CHECKOUT).getCases('sample.greeter.leave')).toThrow(
            new VectorDefectException('parity.json is not valid: `components` must be a list of names'),
        );
    });

    it('rejects a fixture reference with no path', () => {
        directory.write(SEND, {
            operation: 'mail.send',
            cases: [{ id: 'a', input: { fixture: ['é/a.json'] }, expect: 1 }],
        });

        expect(() => getLoader({ components: [] }, directory.path).getCases('mail.send')).toThrow(
            new VectorDefectException('The fixture `["é/a.json"]` of the component `mail` is not a file'),
        );
    });

    it('rejects an operation that names only a component', () => {
        expect(() => getLoader({ components: [] }, CHECKOUT).getCases('sample')).toThrow(
            new VectorDefectException('No vectors exist for the operation `sample`'),
        );
    });

    it('gives the source of a fixture file or directory', () => {
        const loader = getLoader({ components: [] }, CHECKOUT);

        expect(loader.getFixture('sample', 'letters')).toBe(`${CHECKOUT}/component/sample/fixtures/letters`);
        expect(loader.getFixture('sample', 'letters/greeting.json')).toBe(
            `${CHECKOUT}/component/sample/fixtures/letters/greeting.json`,
        );
    });

    it('rejects a missing fixture', () => {
        expect(() => getLoader({ components: [] }, CHECKOUT).getFixture('sample', 'absent')).toThrow(
            new VectorDefectException('The fixture `absent` of the component `sample` does not exist'),
        );
    });

    it('gives the operations in order, and not the order of their files', () => {
        for (const name of ['send-all', 'send']) {
            directory.write(`component/mail/vectors/${name}.json`, {
                operation: `mail.${name}`,
                cases: [{ id: 'a', expect: 1 }],
            });
        }

        expect(getLoader({ components: [] }, directory.path).getOperations('mail')).toStrictEqual([
            'mail.send',
            'mail.send-all',
        ]);
    });
});
