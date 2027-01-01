/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ValueMap } from '../../Support/ValueMap.ts';
import { VectorDefectException } from '../../Throwable/Exception/VectorDefectException.ts';
import { VectorStep } from '../Data/VectorStep.ts';
import { VectorInput } from '../VectorInput.ts';

export class VectorStepFactory {
    protected static readonly KEYS: readonly string[] = ['call', 'args', 'on', 'catches'];

    /**
     * Create the steps of an input.
     *
     * @param on The object of a step that names none
     */
    static fromInput(steps: unknown, on: string | null): VectorStep[] {
        return VectorInput.list(steps).map((step, index) => this.fromStep(step, index, on));
    }

    protected static fromStep(value: unknown, index: number, on: string | null): VectorStep {
        const step = VectorInput.map(value);
        const unknown = ValueMap.getUnknownKey(step, this.KEYS);

        if (unknown !== undefined) {
            throw new VectorDefectException(`Step ${String(index)} holds the unknown key \`${unknown}\``);
        }

        const call = VectorInput.optional(step['call'], (name) => VectorInput.string(name));

        if (call === null) {
            throw new VectorDefectException(`Step ${String(index)} has no \`call\``);
        }

        return new VectorStep(
            call,
            VectorInput.list(step['args'] ?? []),
            VectorInput.optional(step['on'] ?? on, (name) => VectorInput.string(name)),
            VectorInput.boolean(step['catches'] ?? false),
        );
    }
}
