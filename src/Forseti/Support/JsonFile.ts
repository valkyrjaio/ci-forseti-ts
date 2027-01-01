/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { readFileSync } from 'node:fs';

import { VectorDefectException } from '../Throwable/Exception/VectorDefectException.ts';
import { ValueMap } from './ValueMap.ts';

export class JsonFile {
    /**
     * Read a file that holds one JSON map.
     */
    static readMap(path: string): Record<string, unknown> {
        const data = this.parse(path, this.read(path));

        if (!ValueMap.isMap(data)) {
            throw new VectorDefectException(`Cannot read \`${path}\`: it holds no map`);
        }

        return data;
    }

    protected static read(path: string): Uint8Array {
        try {
            return readFileSync(path);
        } catch (error) {
            throw new VectorDefectException(`Cannot read \`${path}\`: it is not a readable file`, { cause: error });
        }
    }

    protected static parse(path: string, content: Uint8Array): unknown {
        try {
            // A plain read replaces a byte that is no UTF-8, and it hides a byte order mark
            return JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(content));
        } catch (error) {
            throw new VectorDefectException(`Cannot read \`${path}\`: ${(error as Error).message}`, { cause: error });
        }
    }
}
