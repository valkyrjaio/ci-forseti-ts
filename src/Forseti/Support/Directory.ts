/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { readdirSync, statSync } from 'node:fs';

import { VectorDefectException } from '../Throwable/Exception/VectorDefectException.ts';
import { CodePointOrder } from './CodePointOrder.ts';

export class Directory {
    /**
     * Check whether a path names a directory.
     */
    static exists(path: string): boolean {
        return statSync(path, { throwIfNoEntry: false })?.isDirectory() === true;
    }

    /**
     * Get the name of each entry of a directory, in order.
     */
    static getNames(path: string): string[] {
        try {
            return CodePointOrder.sort(readdirSync(path));
        } catch (error) {
            throw new VectorDefectException(`Cannot read \`${path}\`: it is not a readable directory`, {
                cause: error,
            });
        }
    }
}
