/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ForsetiRuntimeException } from './Abstract/ForsetiRuntimeException.ts';

export class VectorDefectException extends ForsetiRuntimeException {
    constructor(message: string, options?: ErrorOptions) {
        super(message, options);

        this.name = 'VectorDefectException';
    }
}
