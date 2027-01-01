/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { AnyOrderList } from '../Vector/Data/AnyOrderList.ts';
import { CodePointOrder } from './CodePointOrder.ts';
import { ValueMap } from './ValueMap.ts';

export class ValueText {
    /**
     * Write a value as the text that a message shows.
     */
    static fromValue(value: unknown): string {
        if (value instanceof AnyOrderList) {
            return this.fromValue(value.elements);
        }

        if (Array.isArray(value)) {
            return `[${value.map((element) => this.fromValue(element)).join(',')}]`;
        }

        if (ValueMap.isMap(value)) {
            return this.fromMap(value);
        }

        if (typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)) {
            return JSON.stringify(value);
        }

        if (value === null || value === undefined) {
            return 'null';
        }

        return `<${(Object(value) as object).constructor.name}>`;
    }

    /**
     * Write a map with its keys in the order of their code points.
     */
    protected static fromMap(map: Record<string, unknown>): string {
        const entries = CodePointOrder.sort(Object.keys(map)).map(
            (key) => `${JSON.stringify(key)}:${this.fromValue(map[key])}`,
        );

        return `{${entries.join(',')}}`;
    }
}
