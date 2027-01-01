/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { Checkout } from '../../../../src/Forseti/Checkout/Checkout.ts';
import { Manifest } from '../../../../src/Forseti/Manifest/Manifest.ts';
import { VectorParity } from '../../../../src/Forseti/Vector/VectorParity.ts';
import { GitRepositoryFixture } from '../../Fixtures/GitRepositoryFixture.ts';
import { HarnessVectorFixture } from '../../Fixtures/HarnessVectorFixture.ts';

const cases = HarnessVectorFixture.provide<
    { state: string; continuousIntegration: boolean },
    { status: string; messageContains: string[] }
>('pinned-revision');

describe('pinned-revision', () => {
    const repositories: GitRepositoryFixture[] = [];

    afterEach(() => {
        for (const repository of repositories.splice(0)) {
            repository.directory.remove();
        }
    });

    function createRepository(copy: string = '.'): GitRepositoryFixture {
        const repository = new GitRepositoryFixture(copy);

        repositories.push(repository);

        return repository;
    }

    /**
     * Create a repository at another revision, and get the path of its git directory.
     */
    function createOtherRepository(): string {
        const repository = createRepository();

        repository.initialize();
        repository.commit('Add the vectors to another repository');

        return join(repository.root, '.git');
    }

    /**
     * Bring a repository at the pin into a state, and get its checkout.
     */
    function change(state: string, repository: GitRepositoryFixture): Checkout {
        const { root } = repository;
        const environment = repository.getEnvironment();

        switch (state) {
            case 'at-the-pin':
                break;
            case 'at-another-revision':
                repository.commit('Add one more commit');
                break;
            case 'changed-vector':
                writeFileSync(join(root, 'component/sample/vectors/greeter.greet.json'), '{}');
                break;
            case 'new-vector':
                writeFileSync(join(root, 'component/sample/vectors/greeter.leave.json'), '{}');
                break;
            case 'new-directory':
                repository.directory.write('repository/component/added/vectors/greeter.greet.json', []);
                break;
            case 'changed-elsewhere':
                writeFileSync(join(root, 'NOTES.md'), 'Notes');
                break;
            case 'broken-index':
                writeFileSync(join(root, '.git/index'), 'broken');
                break;
            case 'inside-another-repository':
                return new Checkout(join(root, 'copy'), environment);
            case 'git-variable-names-another-repository':
                return new Checkout(root, { ...environment, GIT_DIR: createOtherRepository() });
            case 'through-a-symbolic-link':
                return new Checkout(repository.link(), environment);
            default:
                throw new Error(`Unknown state \`${state}\``);
        }

        return new Checkout(root, environment);
    }

    /**
     * Build the repository of a state, and get its checkout and the revision to pin.
     */
    function build(state: string, repository: GitRepositoryFixture): [Checkout, string] {
        if (state !== 'plain-copy') {
            repository.initialize();
        }

        if (state === 'plain-copy' || state === 'no-commit') {
            return [new Checkout(repository.root, repository.getEnvironment()), 'a'.repeat(40)];
        }

        const pin = repository.commit();

        return [change(state, repository), pin];
    }

    it.each(cases)('$id', ({ input, expect: expected }) => {
        const repository = createRepository(input.state === 'inside-another-repository' ? 'copy' : '.');
        const [checkout, pin] = build(input.state, repository);
        const manifest = new Manifest(repository.directory.write('parity.json', { vectors: pin, components: [] }));
        const environment = { CI: input.continuousIntegration ? 'true' : '' };
        const outcome = new VectorParity(checkout, manifest, environment).pinnedRevision();

        expect(outcome.status, outcome.message).toBe(expected.status);

        for (const text of expected.messageContains) {
            expect(outcome.message).toContain(text);
        }
    });
});
