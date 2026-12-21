// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import { all, call, put, type SagaGenerator, select } from "typed-redux-saga";

import { type Activity, ActivityActions, ActivitySelectors, LocaleSelectors } from "@com.mgmtp.a12.client/client-core";
import { Dispatcher, LoadThumbnailUrlsJsonRpc2 } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { setThumbnails } from "@com.mgmtp.a12.client/client-core/lib/core/activity/a12-internal/thumbnails/action.js";
import { convertThumbnailResponse } from "@com.mgmtp.a12.client/client-core/lib/core/activity/a12-internal/thumbnails/slice.js";

import { type RequestSelectorMap } from "../../../server-connectors/request-selector-map.js";
import { RequestBuilder } from "../../../server-connectors/requestBuilder.js";
import { RelationshipActions } from "../../actions.js";

import { convertResponses } from "./server/convertResponses.js";
import { createLoadRequests } from "./server/createLoadRequests.js";
import { wrapIfServerError } from "./server/wrapIfServerError.js";

/* @internal */
export function* loadData(
	config: { activityId: string; dataHolders: Activity.DataHolder[] },
	requestSelectorMap: RequestSelectorMap
): SagaGenerator<void> {
	const { activityId, dataHolders } = config;
	const activity = yield* select(ActivitySelectors.activityById(activityId));
	if (activity === undefined) {
		throw new Error(`No activity found for id ${activityId}.`);
	}

	const result = yield* call(createLoadRequests, { activityId, dataHolders, requestSelectorMap });
	const thumbnailRequest = RequestBuilder.loadAllThumbnailURLs();

	try {
		const { language } = yield* select(LocaleSelectors.locale());
		const responses = yield* call(() =>
			Dispatcher.rpc(language, [
				...result.candidateRequests.map(({ request }) => request),
				...result.linkRequests.map(({ request }) => request),
				thumbnailRequest
			])
		);

		const thumbnailResponse = responses.find(LoadThumbnailUrlsJsonRpc2.Response.isInstance);
		if (thumbnailResponse) {
			yield* put(setThumbnails({ activityId, thumbnails: convertThumbnailResponse(thumbnailResponse) }));
		}

		const { candidatePayloads, linkPayloads, setPagePayloads } = yield* call(convertResponses, {
			...result,
			responses,
			activity
		});

		yield* all([
			...candidatePayloads.map((p) => put(RelationshipActions.Commands.setCandidates(p))),
			...linkPayloads.map((p) => put(RelationshipActions.Commands.setLinks(p))),
			...setPagePayloads.map((p) => put(RelationshipActions.Commands.setPage(p)))
		]);
	} catch (error) {
		const activityError = yield* call(wrapIfServerError, error);
		yield* put(
			ActivityActions.error({
				activityId,
				error: activityError,
				operationType: "loading"
			})
		);
	}
}
