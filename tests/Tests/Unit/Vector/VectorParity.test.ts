/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Checkout } from '../../../../src/Forseti/Checkout/Checkout.ts';
import { Manifest } from '../../../../src/Forseti/Manifest/Manifest.ts';
import { Outcome } from '../../../../src/Forseti/Outcome/Data/Outcome.ts';
import { OutcomeStatus } from '../../../../src/Forseti/Outcome/Enum/OutcomeStatus.ts';
import { VectorDefectException } from '../../../../src/Forseti/Throwable/Exception/VectorDefectException.ts';
import { VectorParity } from '../../../../src/Forseti/Vector/VectorParity.ts';
import { HarnessVectorFixture } from '../../Fixtures/HarnessVectorFixture.ts';
import { TemporaryDirectoryFixture } from '../../Fixtures/TemporaryDirectoryFixture.ts';

const CHECKOUT = new Checkout(HarnessVectorFixture.getPath('checkouts/valid'));

describe('VectorParity', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
    });

    function createParity(manifest: string, checkout: Checkout): VectorParity {
        return new VectorParity(checkout, new Manifest(HarnessVectorFixture.getPath(`manifests/${manifest}.json`)));
    }

    it('reports a broken manifest as a defect, for a plain copy too', () => {
        expect(createParity('no-pin', new Checkout(tmpdir())).pinnedRevision()).toStrictEqual(
            new Outcome(OutcomeStatus.DEFECT, 'parity.json is not valid: `vectors` must be a full commit SHA'),
        );
    });

    it('reads from the process whether the check runs in continuous integration', () => {
        const parity = createParity('declared', new Checkout(tmpdir()));

        vi.stubEnv('CI', 'true');

        expect(parity.pinnedRevision().status).toBe(OutcomeStatus.FAILURE);

        vi.stubEnv('CI', undefined);

        expect(parity.pinnedRevision().status).toBe(OutcomeStatus.SKIP);
    });

    it('throws an error that is not of the harness', () => {
        class BrokenCheckout extends Checkout {
            override getRevision(): never {
                throw new TypeError('The code is wrong');
            }
        }

        expect(() => createParity('declared', new BrokenCheckout('/')).pinnedRevision()).toThrow(TypeError);
    });

    it('reports an undeclared component with every consumer as a gap with no list', () => {
        const outcome = createParity('undeclared', CHECKOUT).consumers('sample', [
            'sample.disk.write',
            'sample.greeter.describe',
            'sample.greeter.greet',
            'sample.greeter.read',
        ]);

        expect(outcome).toStrictEqual(
            new Outcome(OutcomeStatus.GAP, 'Gap: parity.json does not declare the component `sample`.'),
        );
    });

    it('reports an undeclared component with no vectors as a defect', () => {
        const outcome = createParity('undeclared', CHECKOUT).consumers('absent', []);

        expect(outcome.status).toBe(OutcomeStatus.DEFECT);
        expect(outcome.message).toMatch(/\/component\/absent\/vectors`: it is not a readable directory$/);
    });

    it('reports each missing name in order', () => {
        const directory = new TemporaryDirectoryFixture();

        try {
            const manifest = directory.write('parity.json', {
                vectors: 'a'.repeat(40),
                components: ['b', 'sample', 'a'],
                adapters: { sample: ['disk'], absent: ['b', 'a'] },
            });
            const parity = new VectorParity(CHECKOUT, new Manifest(manifest));

            expect(parity.knownAdapters()).toStrictEqual(
                new Outcome(OutcomeStatus.FAILURE, 'No vectors exist for the adapters: absent.a, absent.b'),
            );
            expect(parity.knownComponents()).toStrictEqual(
                new Outcome(OutcomeStatus.FAILURE, 'No vectors exist for the components: a, b'),
            );
        } finally {
            directory.remove();
        }
    });

    describe('getConsumedOperations', () => {
        const manifest = new Manifest(HarnessVectorFixture.getPath('manifests/declared.json'));
        const parity = new VectorParity(CHECKOUT, manifest);
        let directory: TemporaryDirectoryFixture;

        beforeEach(() => {
            directory = new TemporaryDirectoryFixture();
        });

        afterEach(() => {
            directory.remove();
        });

        it.each([
            ['the loader', "loader.getCases('mail.send');", ['mail.send']],
            ['the reporter', "reporter.provideVectors('mail.send');", ['mail.send']],
            ['a double quoted string', 'loader.getCases("mail.send");', ['mail.send']],
            ['a template with no variable', 'loader.getCases(`mail.send`);', ['mail.send']],
            ['a string on its own line', "loader.getCases(\n    // The operation\n    'mail.send',\n);", ['mail.send']],
            ['a call with a type argument', "getCases<Mail>('mail.send');", ['mail.send']],
            ['a function in a type argument', "getCases<Map<string, () => void>>('mail.send');", ['mail.send']],
            ['several calls', "a(getCases('mail.send'), getCases('mail.log'));", ['mail.log', 'mail.send']],
            ['the same operation twice', "getCases('mail.send'); getCases('mail.send');", ['mail.send']],
            ['a quote in a pattern', "a.match(/'/); getCases('mail.send');", ['mail.send']],
            ['a quote in a class of a pattern', "a = /[/'`]/; getCases('mail.send');", ['mail.send']],
            ['an escaped quote in a string', "a = '\\''; getCases('mail.send');", ['mail.send']],
            ['a quote in a comment', "/* don't */ getCases('mail.send');", ['mail.send']],
            ['a division', "a = b / 2; getCases('mail.send'); c = d / 2;", ['mail.send']],
            ['a comment', "// loader.getCases('mail.send');", []],
            ['a block comment', "/*\n loader.getCases('mail.send');\n */", []],
            ['a string that holds a call', 'a = "getCases(\'mail.send\')";', []],
            ['another method', "loader.getFixture('mail.send');", []],
            ['a longer name', "loader.getCasesOf('mail.send');", []],
            ['a joined string', "loader.getCases('mail.' + name);", []],
            ['a constant', 'loader.getCases(OPERATION);', []],
            ['a variable in the template', 'loader.getCases(`mail.${name}`);', []],
            ['a name that is no call', "a = [getCases, 'mail.send'];", []],
            ['a comparison', "getCases < 'mail.send'; a('mail.send');", []],
            ['an empty source', '', []],
            ['a source that ends early', 'getCases', []],
            ['a call that ends early', 'getCases(', []],
            ['a string that ends early', "getCases('mail.send'", []],
        ])('reads %s', (_, source, expected) => {
            directory.writeContent('a.test.ts', source);

            expect(parity.getConsumedOperations(directory.path)).toStrictEqual(expected);
        });

        it('reads each TypeScript file of the tree, and gives the operations in order', () => {
            directory.writeContent('a.test.ts', "getCases('mail.send-all');");
            directory.writeContent('Unit/Mail/b.test.ts', "getCases('mail.send');");
            directory.writeContent('Unit/notes.md', "getCases('mail.log');");

            expect(parity.getConsumedOperations(directory.path)).toStrictEqual(['mail.send', 'mail.send-all']);
        });

        it('lets a subclass replace the consumer methods', () => {
            class VectorParityChild extends VectorParity {
                protected static override readonly CONSUMER_METHODS = ['provide'];
            }

            directory.writeContent('a.test.ts', "provide('mail.send'); getCases('mail.log');");

            expect(new VectorParityChild(CHECKOUT, manifest).getConsumedOperations(directory.path)).toStrictEqual([
                'mail.send',
            ]);
        });

        it('lets a subclass add to the consumer methods', () => {
            class VectorParityChild extends VectorParity {
                protected static override readonly CONSUMER_METHODS = [...super.CONSUMER_METHODS, 'provide'];
            }

            directory.writeContent('a.test.ts', "provide('mail.send'); getCases('mail.log');");

            expect(new VectorParityChild(CHECKOUT, manifest).getConsumedOperations(directory.path)).toStrictEqual([
                'mail.log',
                'mail.send',
            ]);
        });

        it('rejects a tree that does not exist', () => {
            const path = join(directory.path, 'absent');

            expect(() => parity.getConsumedOperations(path)).toThrow(
                new VectorDefectException(`Cannot read \`${path}\`: it is not a readable directory`),
            );
        });
    });
});
