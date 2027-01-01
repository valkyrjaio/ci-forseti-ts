/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { Checkout } from '../../../../src/Forseti/Checkout/Checkout.ts';
import { VectorFailureException } from '../../../../src/Forseti/Throwable/Exception/VectorFailureException.ts';
import { GitRepositoryFixture } from '../../Fixtures/GitRepositoryFixture.ts';
import { HarnessVectorFixture } from '../../Fixtures/HarnessVectorFixture.ts';

describe('Checkout', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it('reads the environment of the process by default', () => {
        const path = HarnessVectorFixture.getPath('checkouts/valid');

        vi.stubEnv('VALKYRJA_VECTORS_PATH', path);

        expect(Checkout.fromEnvironment().path).toBe(path);
    });

    it('gives the subclass that reads the environment', () => {
        class CheckoutChild extends Checkout {}

        expect(CheckoutChild.fromEnvironment()).toBeInstanceOf(CheckoutChild);
    });

    it('gives the environment to git', () => {
        const repository = new GitRepositoryFixture();

        try {
            repository.initialize();

            const revision = repository.commit();
            // Git reads its configuration from the home directory, and a broken one stops it
            const environment = { ...repository.getEnvironment(), VALKYRJA_VECTORS_PATH: repository.root };

            expect(Checkout.fromEnvironment(environment).getRevision()).toBe(revision);

            writeFileSync(join(repository.directory.path, '.gitconfig'), '[');

            expect(Checkout.fromEnvironment(environment).getRevision()).toBeNull();
        } finally {
            repository.directory.remove();
        }
    });

    it('gives the changes in order, each with its whole path', () => {
        const repository = new GitRepositoryFixture();

        try {
            repository.initialize();
            repository.commit();

            const vectors = join(repository.root, 'component/sample/vectors');

            rmSync(join(vectors, 'greeter.greet.json'));
            renameSync(join(vectors, 'greeter.read.json'), join(repository.root, 'component/é b.json'));
            repository.stage();
            writeFileSync(join(repository.root, 'A.md'), '');
            writeFileSync(join(repository.root, '\u{1F600}.md'), '');
            writeFileSync(join(repository.root, '\uFF61.md'), '');

            expect(new Checkout(repository.root, repository.getEnvironment()).getChanges()).toStrictEqual([
                'A.md',
                'component/sample/vectors/greeter.greet.json',
                'component/sample/vectors/greeter.read.json',
                'component/é b.json',
                '\uFF61.md',
                '\u{1F600}.md',
            ]);
        } finally {
            repository.directory.remove();
        }
    });

    it('fails when git does not start', () => {
        expect(() => new Checkout('/', { PATH: '/nonexistent' }).getRevision()).toThrow(
            new VectorFailureException('Git cannot read the revision of the Forseti checkout'),
        );
    });
});
