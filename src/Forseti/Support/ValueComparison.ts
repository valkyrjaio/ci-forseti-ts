/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { AnyOrderList } from '../Vector/Data/AnyOrderList.ts';
import { ValueMap } from './ValueMap.ts';

export class ValueComparison {
    /**
     * Check that a result has the value that a case expects.
     */
    static isEqual(expected: unknown, actual: unknown): boolean {
        if (actual instanceof AnyOrderList) {
            return this.isEqualInAnyOrder(expected, actual.elements);
        }

        if (Array.isArray(expected) && Array.isArray(actual)) {
            return this.isEqualList(expected, actual);
        }

        if (this.isEmpty(expected) && this.isEmpty(actual)) {
            return true;
        }

        if (ValueMap.isMap(expected) && ValueMap.isMap(actual)) {
            return this.isEqualMap(expected, actual);
        }

        return (expected ?? null) === (actual ?? null);
    }

    /**
     * Drop each key of a result that the expected map does not list, in each map inside a map.
     */
    static getSubset(expected: unknown, actual: unknown): unknown {
        // A list and an empty map compare in full
        if (!ValueMap.isMap(expected) || !ValueMap.isMap(actual) || this.isEmpty(expected)) {
            return actual;
        }

        return Object.fromEntries(
            Object.entries(actual)
                .filter(([key]) => Object.hasOwn(expected, key))
                .map(([key, value]) => [key, this.getSubset(expected[key], value)]),
        );
    }

    protected static isEqualList(expected: readonly unknown[], actual: readonly unknown[]): boolean {
        return (
            expected.length === actual.length &&
            expected.every((element, index) => this.isEqual(element, actual[index]))
        );
    }

    protected static isEqualMap(expected: Record<string, unknown>, actual: Record<string, unknown>): boolean {
        const keys = Object.keys(expected);

        return (
            keys.length === Object.keys(actual).length &&
            keys.every((key) => Object.hasOwn(actual, key) && this.isEqual(expected[key], actual[key]))
        );
    }

    /**
     * Check that a list holds each expected element as often as the expected list does.
     *
     * Each expected element takes the first equal one, so a projection marks each list inside a marked list, or none.
     */
    protected static isEqualInAnyOrder(expected: unknown, actual: readonly unknown[]): boolean {
        if (this.isEmpty(expected)) {
            return actual.length === 0;
        }

        if (!Array.isArray(expected) || expected.length !== actual.length) {
            return false;
        }

        const rest = [...actual];

        for (const element of expected) {
            const index = rest.findIndex((candidate) => this.isEqual(element, candidate));

            if (index === -1) {
                return false;
            }

            rest.splice(index, 1);
        }

        return true;
    }

    /**
     * Check whether a value is an empty list or an empty map.
     */
    protected static isEmpty(value: unknown): boolean {
        return Array.isArray(value) ? value.length === 0 : ValueMap.isMap(value) && Object.keys(value).length === 0;
    }
}
