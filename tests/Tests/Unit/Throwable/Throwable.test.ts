/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import type { ForsetiThrowable } from '../../../../src/Forseti/Throwable/Contract/ForsetiThrowable.ts';
import { ForsetiInvalidArgumentException } from '../../../../src/Forseti/Throwable/Exception/Abstract/ForsetiInvalidArgumentException.ts';
import { ForsetiRuntimeException } from '../../../../src/Forseti/Throwable/Exception/Abstract/ForsetiRuntimeException.ts';
import { VectorDefectException } from '../../../../src/Forseti/Throwable/Exception/VectorDefectException.ts';

describe('Throwable', () => {
    it('names a defect and keeps its cause', () => {
        const cause = new Error('first');
        const defect: ForsetiThrowable = new VectorDefectException('second', { cause });

        expect(defect).toBeInstanceOf(ForsetiRuntimeException);
        expect(String(defect)).toBe('VectorDefectException: second');
        expect(defect.cause).toBe(cause);
    });

    it('gives an invalid argument a parent of its own', () => {
        const exception: ForsetiThrowable = new (class extends ForsetiInvalidArgumentException {})('a');

        expect(exception).toBeInstanceOf(Error);
        expect(exception).not.toBeInstanceOf(ForsetiRuntimeException);
    });
});
