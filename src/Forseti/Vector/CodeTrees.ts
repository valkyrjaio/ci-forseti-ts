/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { realpathSync } from 'node:fs';
import { sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Directory } from '../Support/Directory.ts';
import { VectorDefectException } from '../Throwable/Exception/VectorDefectException.ts';

export class CodeTrees {
    /** A stack frame with its file, as a path or as a file URL. */
    protected static readonly FRAME =
        /^\s*at (?:.*? \()?(?:async )?(?<file>(?:file:\/\/|\/|[A-Za-z]:[\\/]).*?):\d+:\d+\)?$/;

    protected readonly source: readonly string[];

    protected readonly tests: readonly string[];

    protected readonly harness: readonly string[];

    /**
     * @param source The directory that holds the code under test
     * @param tests  The directories that hold the tests
     */
    constructor(source: string, tests: readonly string[]) {
        this.source = this.getPrefixes([source]);
        this.tests = this.getPrefixes(tests);
        this.harness = this.getPrefixes([fileURLToPath(new URL('..', import.meta.url))]);
    }

    /**
     * Check whether the tests raised an error, or get null when no frame is in a tree.
     */
    isRaisedByTests(error: Error): boolean | null {
        for (const { file, isAsync } of this.getFrames(error)) {
            if (this.isIn(file, this.harness)) {
                // The frames behind an async harness frame only wait for the harness, so they raised nothing
                if (isAsync) {
                    return null;
                }

                continue;
            }

            if (this.isIn(file, this.tests)) {
                return true;
            }

            if (this.isIn(file, this.source)) {
                return false;
            }
        }

        return null;
    }

    /**
     * Get the frames that name a file, from the point of the raise outward.
     */
    protected getFrames(error: Error): { file: string; isAsync: boolean }[] {
        // The stack starts with the message, which can hold a line that looks like a frame
        const lines = (error.stack ?? '').replace(error.message, () => '').split('\n');

        return lines.flatMap((line) => {
            const file = (this.constructor as typeof CodeTrees).FRAME.exec(line)?.groups?.['file'];

            return file === undefined
                ? []
                : [
                      {
                          file: file.startsWith('file:') ? fileURLToPath(file) : file,
                          isAsync: /^\s*at async /.test(line),
                      },
                  ];
        });
    }

    protected getPrefixes(directories: readonly string[]): string[] {
        return directories.map((directory) => {
            // A wrong directory could turn a defect of the test into a result of the port
            if (!Directory.exists(directory)) {
                throw new VectorDefectException(`Cannot read \`${directory}\`: it is not a readable directory`);
            }

            // A frame names the real path of its file
            return realpathSync(directory) + sep;
        });
    }

    protected isIn(file: string, prefixes: readonly string[]): boolean {
        return prefixes.some((prefix) => file.startsWith(prefix));
    }
}
