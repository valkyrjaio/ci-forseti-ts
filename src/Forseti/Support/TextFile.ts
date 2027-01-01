/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { readFileSync } from 'node:fs';

import { VectorDefectException } from '../Throwable/Exception/VectorDefectException.ts';

export class TextFile {
    /**
     * Read a file as UTF-8 text.
     */
    static read(path: string): string {
        try {
            return readFileSync(path, 'utf8');
        } catch (error) {
            throw new VectorDefectException(`Cannot read \`${path}\`: it is not a readable file`, { cause: error });
        }
    }
}
