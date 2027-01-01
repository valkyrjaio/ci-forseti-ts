/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export class ValueMap {
    /**
     * Check whether a value is a map of neutral data, and not a list or an object of a class.
     */
    static isMap(value: unknown): value is Record<string, unknown> {
        if (typeof value !== 'object' || value === null) {
            return false;
        }

        const prototype: unknown = Object.getPrototypeOf(value);

        return prototype === Object.prototype || prototype === null;
    }

    /**
     * Get the first key of a map that a list of known keys does not hold.
     */
    static getUnknownKey(map: Record<string, unknown>, known: readonly string[]): string | undefined {
        return Object.keys(map).find((key) => !known.includes(key));
    }
}
