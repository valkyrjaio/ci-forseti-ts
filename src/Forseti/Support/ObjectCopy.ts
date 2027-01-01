/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export class ObjectCopy {
    /**
     * Copy an object with its class, and replace some of its properties.
     */
    static create<T extends object>(object: T, changes: object): T {
        return Object.assign(Object.create(Object.getPrototypeOf(object) as object | null) as T, object, changes);
    }
}
