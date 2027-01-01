/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { VectorCase } from './VectorCase.ts';

export class VectorFile {
    /**
     * @param adapter The adapter that the file needs, or null for a file of every port
     * @param cases   The cases, each fixture reference in an input left as it is
     */
    constructor(
        readonly adapter: string | null,
        readonly cases: readonly VectorCase[],
    ) {}
}
