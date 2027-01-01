/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

/**
 * A directory that a test fills with files.
 */
export class TemporaryDirectoryFixture {
    readonly path: string = mkdtempSync(join(tmpdir(), 'forseti-'));

    /**
     * Write a value as JSON, and get the path of the file.
     */
    write(file: string, value: unknown): string {
        return this.writeContent(file, JSON.stringify(value));
    }

    /**
     * Write a content as it is, and get the path of the file.
     */
    writeContent(file: string, content: string | Uint8Array): string {
        const path = join(this.path, file);

        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, content);

        return path;
    }

    remove(): void {
        rmSync(this.path, { recursive: true });
    }
}
