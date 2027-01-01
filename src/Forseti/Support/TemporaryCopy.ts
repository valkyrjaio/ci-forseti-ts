/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { chmodSync, copyFileSync, mkdtempSync, readdirSync, rmdirSync, rmSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import { VectorDefectException } from '../Throwable/Exception/VectorDefectException.ts';

export class TemporaryCopy {
    /** The copies that `removeAll()` removes. */
    protected static readonly copies: string[] = [];

    /**
     * Copy a file to a new directory of its own.
     *
     * @param parent The directory that gets the new directory
     */
    static create(source: string, parent: string): string {
        const target = join(this.createDirectory(parent), basename(source));

        this.copies.push(target);

        try {
            copyFileSync(source, target);
        } catch (error) {
            throw new VectorDefectException(`Cannot copy \`${source}\` to \`${target}\``, { cause: error });
        }

        return target;
    }

    /**
     * Remove a copy, its directory, and everything in that directory.
     */
    static remove(path: string): void {
        this.removeDirectory(dirname(path));
    }

    /**
     * Remove every copy of this process.
     */
    static removeAll(): void {
        for (const copy of this.copies.splice(0)) {
            this.remove(copy);
        }
    }

    protected static createDirectory(parent: string): string {
        const prefix = join(parent, 'valkyrja-vector-');

        try {
            return mkdtempSync(prefix);
        } catch (error) {
            throw new VectorDefectException(`Cannot create the directory \`${prefix}\``, { cause: error });
        }
    }

    protected static removeDirectory(directory: string): void {
        // A test can remove a directory or take its permissions away, and the removal must not fail
        try {
            chmodSync(directory, 0o700);

            for (const entry of readdirSync(directory, { withFileTypes: true })) {
                const path = join(directory, entry.name);

                if (entry.isDirectory()) {
                    this.removeDirectory(path);
                } else {
                    rmSync(path, { force: true });
                }
            }

            rmdirSync(directory);
        } catch {
            return;
        }
    }
}
