/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { execFileSync } from 'node:child_process';
import type { ExecFileSyncOptionsWithStringEncoding } from 'node:child_process';
import { cpSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';

import { HarnessVectorFixture } from './HarnessVectorFixture.ts';
import { TemporaryDirectoryFixture } from './TemporaryDirectoryFixture.ts';

/**
 * A git repository in a temporary directory, with a copy of a valid checkout that a test changes.
 */
export class GitRepositoryFixture {
    readonly directory = new TemporaryDirectoryFixture();

    /** The root of the repository. */
    readonly root = join(this.directory.path, 'repository');

    /**
     * @param copy The directory of the copy, relative to the root
     */
    constructor(copy: string = '.') {
        cpSync(HarnessVectorFixture.getPath('checkouts/valid'), join(this.root, copy), { recursive: true });
    }

    initialize(): void {
        this.git('init', '--quiet');
    }

    stage(): void {
        this.git('add', '--all');
    }

    /**
     * Get an environment with which git reads no configuration of the user.
     */
    getEnvironment(): Record<string, string | undefined> {
        return { PATH: process.env['PATH'], HOME: this.directory.path };
    }

    /**
     * Commit every file, and get the revision.
     */
    commit(message: string = 'Add the vectors'): string {
        const identity = ['-c', 'user.name=Forseti', '-c', 'user.email=forseti@example.com'];

        this.stage();
        this.git(...identity, 'commit', '--quiet', '--allow-empty', '-m', message);

        return this.git('rev-parse', 'HEAD').trim();
    }

    /**
     * Link to the root, and get the path of the link.
     */
    link(): string {
        const link = join(this.directory.path, 'link');

        symlinkSync(this.root, link);

        return link;
    }

    private git(...command: string[]): string {
        const options: ExecFileSyncOptionsWithStringEncoding = {
            encoding: 'utf8',
            // No hook and no configuration of the user reaches the repository
            env: { ...this.getEnvironment(), GIT_CONFIG_NOSYSTEM: '1' },
        };

        // The PATH of the caller finds git, because git has no path that is the same on each machine
        return execFileSync('git', ['-C', this.root, ...command], options); // NOSONAR
    }
}
