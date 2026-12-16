// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { fork } from "typed-redux-saga";
import type { SagaGenerator } from "typed-redux-saga";

import type { RelationshipEngineMiddlewareOptions } from "../middlewares/types.js";

import { dropdownItemSelectedSaga } from "./dropdownItemSelectedSaga.js";
import { editLinkDocumentSaga } from "./editLinkDocumentSaga.js";
import { editModalLifecycleSaga } from "./editModalLifecycleSaga.js";
import { linkLifecycleSaga } from "./linkLifecycleSaga.js";
import { loadDropdownCandidatesSaga } from "./loadDropdownCandidatesSaga.js";
import { loadSubDocumentGraphsSaga } from "./loadSubDocumentGraphsSaga.js";
import { onRepeatRowAddedSaga } from "./onRepeatRowAddedSaga.js";
import { scdmComputationSaga } from "./scdmComputationSaga.js";

/**
 * @internal
 * Creates the root saga combining all relationship engine sagas.
 *
 * @param options - Optional middleware options (e.g. kernelOptionsProvider for SCDM computation).
 */
export function createRelationshipEngineSagas(options?: RelationshipEngineMiddlewareOptions) {
	return function* relationshipEngineSagaRoot(): SagaGenerator<void> {
		yield* fork(scdmComputationSaga, options);
		yield* fork(editModalLifecycleSaga);
		yield* fork(linkLifecycleSaga);
		yield* fork(dropdownItemSelectedSaga);
		yield* fork(editLinkDocumentSaga);
		yield* fork(loadSubDocumentGraphsSaga);
		yield* fork(loadDropdownCandidatesSaga);
		yield* fork(onRepeatRowAddedSaga);
	};
}
