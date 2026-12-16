// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module store
 */

import { select, type SagaGenerator } from "typed-redux-saga";

import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import { FormEngineSelectors } from "@com.mgmtp.a12.formengine/formengine-core";

/** @internal */
export function* selectFormModel(activityId: string): SagaGenerator<FormModel | undefined> {
	const engineState = yield* select(FormEngineSelectors.engineState(activityId));

	return engineState?.models?.formModel;
}
