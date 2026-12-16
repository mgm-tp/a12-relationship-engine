// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { call, select, type SagaGenerator } from "typed-redux-saga";

import { ModelPath } from "@com.mgmtp.a12.base/base-model-api";
import { type Selector, LocaleSelectors } from "@com.mgmtp.a12.client/client-core";
import {
	Dispatcher,
	type QueryJsonRpc2Request,
	type QueryJsonRpc2Response
} from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { RequestSelectorMapNG as RERequestSelectorMap } from "../../requestSelectorMap.js";

/**
 * @internal
 * Extra payload passed via `ActivityActions.loadData` to trigger a groupPath-scoped
 * document graph reload (e.g. after a link add or dropdown selection).
 */
export interface GroupPathLoadPayload {
	readonly groupPath: ModelPath;
	readonly docRef?: string;
}

/**
 * @internal
 */
export function isGroupPathLoadPayload(details: unknown): details is GroupPathLoadPayload {
	return typeof details === "object" && details !== null && "groupPath" in details;
}

/**
 * @internal
 * Specification for building a single groupPath subtree query request.
 */
export interface GroupPathRequestSpec {
	readonly activityId: string;
	readonly id: string;
	readonly targetDocumentModel: string;
	readonly docRef: string;
	/** Omitted for a flat single-document fetch (no `fields` projection on the request). */
	readonly groupPath?: ModelPath;
	/** `true` -> `document-graph` projection; `false` -> flat `document` projection. */
	readonly isCdm: boolean;
}

/** @internal */
export function* buildGroupPathRequest(
	spec: GroupPathRequestSpec,
	requestSelectorMap: RERequestSelectorMap
): SagaGenerator<QueryJsonRpc2Request> {
	return yield* select(buildGroupPathQuerySelector(spec, requestSelectorMap));
}

/** @internal */
export function buildGroupPathQuerySelector(
	spec: GroupPathRequestSpec,
	requestSelectorMap: RERequestSelectorMap
): Selector<QueryJsonRpc2Request> {
	return spec.isCdm
		? requestSelectorMap.queryDocumentGraph(buildGroupPathQueryConfig(spec))
		: requestSelectorMap.queryDocument(buildDocumentQueryConfig(spec));
}

/** @internal Builds the `queryDocumentGraph` config, omitting `fields` when `groupPath` is absent. */
export function buildGroupPathQueryConfig(spec: GroupPathRequestSpec): RERequestSelectorMap.QueryDocumentGraphConfig {
	return {
		activityId: spec.activityId,
		id: spec.id,
		targetDocumentModel: spec.targetDocumentModel,
		paging: { pageNumber: 0, pageSize: 1 },
		constraint: { operator: "exact_match", field: "/__meta/docRef", value: spec.docRef },
		...(spec.groupPath ? { fields: [ModelPath.toString(spec.groupPath)] } : {})
	};
}

/** @internal */
export function buildDocumentQueryConfig(spec: GroupPathRequestSpec): RERequestSelectorMap.QueryDocumentConfig {
	return {
		activityId: spec.activityId,
		id: spec.id,
		targetDocumentModel: spec.targetDocumentModel,
		constraint: { operator: "exact_match", field: "/__meta/docRef", value: spec.docRef }
	};
}

/**
 * @internal
 * Builds and executes a batched RPC call for N groupPath subtree specs.
 * Returns one `DocumentGraphProjection` per spec, in the same order.
 */
export function* fetchGroupPathProjections(
	specs: ReadonlyArray<GroupPathRequestSpec>,
	requestSelectorMap: RERequestSelectorMap
): SagaGenerator<QueryJsonRpc2Response.DocumentGraphProjection[]> {
	const { language } = yield* select(LocaleSelectors.locale());

	const requests: QueryJsonRpc2Request[] = [];

	for (const spec of specs) {
		const request = yield* buildGroupPathRequest(spec, requestSelectorMap);
		requests.push(request);
	}

	const responses = yield* call(() => Dispatcher.rpc(language, requests));

	return responses as QueryJsonRpc2Response.DocumentGraphProjection[];
}
