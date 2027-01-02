/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { AnyOrderList } from '../Vector/Data/AnyOrderList.ts';
import { ValueMap } from './ValueMap.ts';

export class ValueCopy {
    /**
     * Copy each list and each map of a value, and keep any other object as it is.
     */
    static fromValue(value: unknown): unknown {
        if (value instanceof AnyOrderList) {
            return new AnyOrderList(this.fromList(value.elements));
        }

        if (Array.isArray(value)) {
            return this.fromList(value);
        }

        if (ValueMap.isMap(value)) {
            return Object.fromEntries(Object.entries(value).map(([key, element]) => [key, this.fromValue(element)]));
        }

        return value;
    }

    protected static fromList(list: readonly unknown[]): unknown[] {
        return list.map((element) => this.fromValue(element));
    }
}
