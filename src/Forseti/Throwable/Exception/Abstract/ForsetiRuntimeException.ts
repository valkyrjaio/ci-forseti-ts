/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ForsetiThrowable } from '../../Contract/ForsetiThrowable.ts';

export abstract class ForsetiRuntimeException extends Error implements ForsetiThrowable {}
