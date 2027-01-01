/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export class CodePointOrder {
    /**
     * Get the texts in the order of their code points.
     */
    static sort(texts: readonly string[]): string[] {
        return texts.toSorted((first, second) => this.compare(first, second));
    }

    protected static compare(first: string, second: string): number {
        // The order of the UTF-8 bytes is the order of the code points, and the one of a plain sort is not
        return Buffer.compare(Buffer.from(first), Buffer.from(second));
    }
}
