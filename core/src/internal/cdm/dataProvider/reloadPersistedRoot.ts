// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/data-provider
 * @experimental
 */

import { put, call, type SagaGenerator } from "typed-redux-saga";

import type { DataProvider } from "@com.mgmtp.a12.client/client-core";
import { type JsonRpc2Response, AddDocumentJsonRpc2Response } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { DeepReadonly, DocumentGraph } from "../../documentGraph/core/index.js";
import { DgActions } from "../../documentGraph/redux/index.js";
import { wrapIfServerError } from "../../relationship/platform/relationshipDataProvider/server/wrapIfServerError.js";
import type { RequestSelectorMap } from "../../server-connectors/request-selector-map.js";
import type { EffectiveChangeList } from "../cdd/core/effectiveChanges/toEffectiveChanges.js";
import type { ScdmDataHolderShape } from "../cdd/redux/dhReducersImpl.js";
import { isNewDocRef } from "../cdd/redux/newDocRef.js";
import type { QueryPath } from "../cdmCommons/queryPath.js";

import { addDocumentRequestId } from "./convertMutations.js";
import { loadPath } from "./loadPath.js";

/** @internal */
export type ScdmData = NonNullable<ScdmDataHolderShape["data"]>;

/** @internal */
export interface PendingSave {
	readonly activityId: string;
	readonly changeList: EffectiveChangeList;
	readonly scdmData: ScdmData;
	readonly selectedLinkId: string | undefined;
	readonly details: DataProvider.SaveDataActionPayload;
	readonly relatedActivityId: string | undefined;
}

/** @internal */
export type ReloadResult =
	| { readonly instance: string | undefined; readonly reloadFailed: false }
	| { readonly instance: string | undefined; readonly reloadFailed: true; readonly error: unknown };

/**
 * @internal
 *
 * Returns the reload failure instead of dispatching it: the caller ends the save first, since
 * client-core ignores `save.done` for a data holder whose loading state is "error".
 */
export function* reloadPersistedRoot(
	{ activityId, scdmData, selectedLinkId, details }: PendingSave,
	responses: JsonRpc2Response[],
	requestSelectorMap: RequestSelectorMap
): SagaGenerator<ReloadResult> {
	const { cddState, documentGraph } = scdmData;
	let instance: string | undefined;

	try {
		instance = savedDocRefOfNewRoot(cddState.rootDocRef, responses);

		if (details.updateActivityData) {
			const queryRoot: QueryPath = { docRef: instance ?? cddState.rootDocRef, path: "" };
			yield* call(loadPath, activityId, cddState.cdm, queryRoot, selectedLinkId, requestSelectorMap);
		}
	} catch (error) {
		yield* call(dropPendingChanges, activityId, documentGraph);

		return { instance, reloadFailed: true, error: yield* call(wrapIfServerError, error) };
	}

	return { instance, reloadFailed: false };
}

// Failure path only: on success, an empty changelog followed by the merge would share one change
// counter, and the cdd state cache would drop the merge.
function* dropPendingChanges(activityId: string, documentGraph: DeepReadonly<DocumentGraph>): SagaGenerator<void> {
	yield* put(DgActions.setDg({ activityId, documentGraph }));
}

function savedDocRefOfNewRoot(rootDocRef: string, responses: JsonRpc2Response[]): string | undefined {
	if (!isNewDocRef(rootDocRef)) {
		return undefined;
	}

	const requestId = addDocumentRequestId(rootDocRef);
	const response = responses.find((candidate) => candidate.id === requestId);

	if (response === undefined || !AddDocumentJsonRpc2Response.isInstance(response)) {
		throw new Error(`The save of the new root document ${rootDocRef} returned no docRef for request ${requestId}.`);
	}

	return response.result.docRef;
}
