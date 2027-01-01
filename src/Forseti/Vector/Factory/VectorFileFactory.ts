/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ValueMap } from '../../Support/ValueMap.ts';
import { VectorDefectException } from '../../Throwable/Exception/VectorDefectException.ts';
import { VectorCase } from '../Data/VectorCase.ts';
import { VectorFile } from '../Data/VectorFile.ts';
import { Comparison } from '../Enum/Comparison.ts';

export class VectorFileFactory {
    protected static readonly FILE_KEYS: readonly string[] = ['operation', 'returns', 'compare', 'adapter', 'cases'];

    protected static readonly CASE_KEYS: readonly string[] = ['id', 'input', 'expect', 'throws', 'message', 'fails'];

    protected static readonly OUTCOME_KEYS: readonly string[] = ['expect', 'throws', 'fails'];

    /**
     * Create a vector file from its decoded map.
     *
     * @param map      The decoded map
     * @param declared Whether the manifest declares the component of the operation
     */
    static fromMap(operation: string, map: Record<string, unknown>, declared: boolean): VectorFile {
        const unknown = ValueMap.getUnknownKey(map, this.FILE_KEYS);

        if (unknown !== undefined) {
            throw this.getInvalidException(operation, `it holds the unknown key \`${unknown}\``);
        }

        this.validateOperation(operation, map['operation']);

        const compare = this.getCompare(operation, map);
        const adapter = this.getAdapter(operation, map);

        return new VectorFile(adapter, this.getCases(operation, map['cases'], compare, declared));
    }

    protected static validateOperation(operation: string, named: unknown): void {
        if (named !== operation) {
            throw this.getInvalidException(
                operation,
                `it names the operation \`${typeof named === 'string' ? named : ''}\``,
            );
        }
    }

    protected static getCompare(operation: string, map: Record<string, unknown>): Comparison {
        if (!('compare' in map)) {
            return Comparison.EXACT;
        }

        if (map['compare'] !== 'subset') {
            throw this.getInvalidException(operation, '`compare` must be `subset`');
        }

        return Comparison.SUBSET;
    }

    protected static getAdapter(operation: string, map: Record<string, unknown>): string | null {
        if (!('adapter' in map)) {
            return null;
        }

        if (typeof map['adapter'] !== 'string') {
            throw this.getInvalidException(operation, '`adapter` must be a string');
        }

        return map['adapter'];
    }

    protected static getCases(operation: string, cases: unknown, compare: Comparison, declared: boolean): VectorCase[] {
        if (!Array.isArray(cases) || cases.length === 0) {
            throw this.getInvalidException(operation, 'it holds no cases');
        }

        const ids = new Set<string>();

        return cases.map((vectorCase: unknown, index) => {
            if (!ValueMap.isMap(vectorCase)) {
                throw this.getInvalidException(operation, `case ${String(index)} has no id`);
            }

            const id = this.getId(operation, index, vectorCase);

            if (ids.has(id)) {
                throw this.getInvalidException(operation, `the id \`${id}\` appears twice`);
            }

            ids.add(id);
            this.validateCase(operation, id, vectorCase);

            return this.createCase(operation, id, vectorCase, compare, declared);
        });
    }

    protected static getId(operation: string, index: number, vectorCase: Record<string, unknown>): string {
        const id = vectorCase['id'];

        if (typeof id !== 'string' || id === '') {
            throw this.getInvalidException(operation, `case ${String(index)} has no id`);
        }

        return id;
    }

    /**
     * @param vectorCase A case that `validateCase()` accepts
     */
    protected static createCase(
        operation: string,
        id: string,
        vectorCase: { input?: unknown; expect?: unknown; throws?: string; message?: string },
        compare: Comparison,
        declared: boolean,
    ): VectorCase {
        return new VectorCase(
            id,
            operation.replace(/\..*$/s, ''),
            vectorCase.input ?? null,
            vectorCase.expect ?? null,
            vectorCase.throws ?? null,
            'fails' in vectorCase,
            vectorCase.message ?? null,
            compare,
            declared,
        );
    }

    protected static validateCase(operation: string, id: string, vectorCase: Record<string, unknown>): void {
        const unknown = ValueMap.getUnknownKey(vectorCase, this.CASE_KEYS);

        if (unknown !== undefined) {
            throw this.getInvalidException(operation, `the case \`${id}\` holds the unknown key \`${unknown}\``);
        }

        if (this.OUTCOME_KEYS.filter((key) => key in vectorCase).length !== 1) {
            throw this.getInvalidException(
                operation,
                `the case \`${id}\` must hold one of \`expect\`, \`throws\` and \`fails\``,
            );
        }

        if ('throws' in vectorCase && typeof vectorCase['throws'] !== 'string') {
            throw this.getInvalidException(operation, `\`throws\` of the case \`${id}\` must be a string`);
        }

        if ('message' in vectorCase && (typeof vectorCase['message'] !== 'string' || !('throws' in vectorCase))) {
            throw this.getInvalidException(
                operation,
                `\`message\` of the case \`${id}\` must be a string beside \`throws\``,
            );
        }

        if ('fails' in vectorCase && vectorCase['fails'] !== true) {
            throw this.getInvalidException(operation, `\`fails\` of the case \`${id}\` must be \`true\``);
        }
    }

    protected static getInvalidException(operation: string, reason: string): VectorDefectException {
        return new VectorDefectException(`The vector file of the operation \`${operation}\` is not valid: ${reason}`);
    }
}
