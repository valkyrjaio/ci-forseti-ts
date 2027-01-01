/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { spawnSync } from 'node:child_process';
import type { SpawnSyncOptionsWithStringEncoding } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { join } from 'node:path';

import { CodePointOrder } from '../Support/CodePointOrder.ts';
import { Directory } from '../Support/Directory.ts';
import { VectorDefectException } from '../Throwable/Exception/VectorDefectException.ts';
import { VectorFailureException } from '../Throwable/Exception/VectorFailureException.ts';
import { GitResult } from './Data/GitResult.ts';

export class Checkout {
    static readonly PATH_VARIABLE = 'VALKYRJA_VECTORS_PATH';

    /**
     * @param path        The path of a Forseti checkout
     * @param environment The environment that git gets
     */
    constructor(
        readonly path: string,
        protected readonly environment: Readonly<Record<string, string | undefined>> = process.env,
    ) {}

    /**
     * Create a checkout from the path that an environment holds.
     */
    static fromEnvironment(environment: Readonly<Record<string, string | undefined>> = process.env): Checkout {
        const path = environment[this.PATH_VARIABLE] ?? '';

        if (path === '' || !Directory.exists(join(path, 'component'))) {
            throw new VectorDefectException(
                `Set ${this.PATH_VARIABLE} to the absolute path of a checkout of Forseti at the pinned revision`,
            );
        }

        return new this(path, environment);
    }

    /**
     * Get the revision of the checkout, or null when the path is not a git checkout of its own.
     */
    getRevision(): string | null {
        const topLevel = this.runGit(['rev-parse', '--show-toplevel']);

        // Git also answers inside a directory of another repository, and it then names that repository
        // The definition counts each failure of this command as no checkout, such as a broken configuration
        if (topLevel.started && !this.isRoot(topLevel)) {
            return null;
        }

        const revision = this.runGit(['rev-parse', '--verify', 'HEAD']);

        if (!revision.succeeded) {
            throw new VectorFailureException('Git cannot read the revision of the Forseti checkout');
        }

        return this.getLine(revision);
    }

    /**
     * Get the path of each local change in the checkout, in order.
     */
    getChanges(): string[] {
        const status = this.runGit([
            '--no-optional-locks',
            'status',
            '--porcelain',
            '-z',
            '--no-renames',
            '--untracked-files=all',
        ]);

        if (!status.succeeded) {
            throw new VectorFailureException('Git cannot read the changes of the Forseti checkout');
        }

        // Each entry ends with a NUL, and it holds two letters and a space before the path
        const entries = status.output.split('\0').slice(0, -1);

        return CodePointOrder.sort(entries.map((entry) => entry.slice(3)));
    }

    protected isRoot(topLevel: GitResult): boolean {
        return topLevel.succeeded && realpathSync(this.getLine(topLevel)) === realpathSync(this.path);
    }

    protected getLine(result: GitResult): string {
        return result.output.replace(/\n$/, '');
    }

    /**
     * Run git in the checkout, and get its output.
     */
    protected runGit(command: readonly string[]): GitResult {
        // A git hook exports GIT_DIR, and git then reads the repository of the hook
        const environment = Object.entries(this.environment).filter(([name]) => !name.startsWith('GIT_'));

        const options: SpawnSyncOptionsWithStringEncoding = {
            encoding: 'utf8',
            env: Object.fromEntries(environment),
            maxBuffer: Infinity,
            stdio: ['ignore', 'pipe', 'ignore'],
        };

        // The PATH of the caller finds git, because git has no path that is the same on each machine
        const result = spawnSync('git', ['-C', this.path, ...command], options); // NOSONAR

        return new GitResult(result.error === undefined, result.status === 0, result.stdout);
    }
}
