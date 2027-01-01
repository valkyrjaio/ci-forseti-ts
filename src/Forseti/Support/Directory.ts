/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { statSync } from 'node:fs';

export class Directory {
    /**
     * Check whether a path names a directory.
     */
    static exists(path: string): boolean {
        return statSync(path, { throwIfNoEntry: false })?.isDirectory() === true;
    }
}
