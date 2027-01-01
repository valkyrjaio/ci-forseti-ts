/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ValueMap } from '../Support/ValueMap.ts';
import { ValueText } from '../Support/ValueText.ts';
import { VectorDefectException } from '../Throwable/Exception/VectorDefectException.ts';

export class VectorInput {
    /**
     * Read a map. An empty list is an empty map.
     */
    static map(value: unknown): Record<string, unknown> {
        if (Array.isArray(value) && value.length === 0) {
            return {};
        }

        if (!ValueMap.isMap(value)) {
            throw this.getDefect('a map', value);
        }

        return value;
    }

    /**
     * Read a list. An empty map is an empty list.
     */
    static list(value: unknown): unknown[] {
        if (ValueMap.isMap(value) && Object.keys(value).length === 0) {
            return [];
        }

        if (!Array.isArray(value)) {
            throw this.getDefect('a list', value);
        }

        return value;
    }

    /**
     * Read a text.
     */
    static string(value: unknown): string {
        if (typeof value !== 'string') {
            throw this.getDefect('a string', value);
        }

        return value;
    }

    /**
     * Read a number that is whole.
     */
    static integer(value: unknown): number {
        if (typeof value !== 'number' || !Number.isInteger(value)) {
            throw this.getDefect('an integer', value);
        }

        return value;
    }

    /**
     * Read a number.
     */
    static number(value: unknown): number {
        if (typeof value !== 'number') {
            throw this.getDefect('a number', value);
        }

        return value;
    }

    /**
     * Read a boolean.
     */
    static boolean(value: unknown): boolean {
        if (typeof value !== 'boolean') {
            throw this.getDefect('a boolean', value);
        }

        return value;
    }

    /**
     * Read a name, and get the value that the test maps to it.
     *
     * @param names The value of each canonical name
     */
    static name<T>(value: unknown, names: Readonly<Record<string, T>>): T {
        const name = this.string(value);

        if (!Object.hasOwn(names, name)) {
            throw new VectorDefectException(`The test maps nothing to the name \`${name}\``);
        }

        return names[name] as T;
    }

    /**
     * Read a value that can be null.
     *
     * @param read Reads a value that is not null
     */
    static optional<T>(value: unknown, read: (value: unknown) => T): T | null {
        return value === null || value === undefined ? null : read(value);
    }

    /**
     * Get the throwable for a value of another type.
     *
     * @param type The type that the test reads
     */
    protected static getDefect(type: string, value: unknown): VectorDefectException {
        return new VectorDefectException(`The test reads ${type}, and the vector holds ${ValueText.fromValue(value)}`);
    }
}
