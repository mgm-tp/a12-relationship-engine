// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { put, takeEvery, type SagaGenerator } from "typed-redux-saga";

import { ActivityActions } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

// eslint-disable-next-line no-restricted-imports
import type { LoadSubDocumentGraphPayload } from "../../../client/internal/dataProvider/load/LoadSubDocumentGraphHandler.js";
import { RelationshipEngineActions } from "../actions.js";

export function* loadSubDocumentGraphsSaga(): SagaGenerator<void> {
	yield* takeEvery(
		RelationshipEngineActions.Commands.loadSubDocumentGraphs.started,
		handleLoadSubDocumentGraphsStarted
	);
}

function* handleLoadSubDocumentGraphsStarted(
	action: Action<RelationshipEngineActions.Commands.LoadSubDocumentGraphs.Params>
): SagaGenerator<void> {
	const { activityId, subtrees } = action.payload;

	const subtreeBatchPayload: LoadSubDocumentGraphPayload = { subtreeFetches: subtrees };
	yield* put(
		ActivityActions.loadData({
			activityId,
			dataHolderDescriptors: [],
			...subtreeBatchPayload
		})
	);
}
