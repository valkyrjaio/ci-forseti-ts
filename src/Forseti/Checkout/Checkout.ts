/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { join } from 'node:path';

import { Directory } from '../Support/Directory.ts';
import { VectorDefectException } from '../Throwable/Exception/VectorDefectException.ts';

export class Checkout {
    static readonly PATH_VARIABLE = 'VALKYRJA_VECTORS_PATH';

    /**
     * @param path The path of a Forseti checkout
     */
    constructor(readonly path: string) {}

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

        return new this(path);
    }
}
