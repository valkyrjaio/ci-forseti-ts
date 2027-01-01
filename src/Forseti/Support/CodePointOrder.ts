/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export class CodePointOrder {
    /**
     * Compare two texts by their code points, for a sort.
     */
    static compare(first: string, second: string): number {
        // The order of the UTF-8 bytes is the order of the code points, and the one of a plain sort is not
        return Buffer.compare(Buffer.from(first), Buffer.from(second));
    }
}
