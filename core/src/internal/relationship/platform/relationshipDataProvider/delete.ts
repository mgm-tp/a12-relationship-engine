// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import { put, call, select, type SagaGenerator } from "typed-redux-saga";

import {
	Activity,
	ActivitySagas,
	ActivityActions,
	LocaleSelectors,
	ActivitySelectors,
	type DataProvider
} from "@com.mgmtp.a12.client/client-core";
import {
	Dispatcher,
	type DocumentJsonRpc2Request,
	type RelationshipJsonRpc2request
} from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { RequestSelectorMap } from "../../../server-connectors/request-selector-map.js";
import { Relationship as RelationshipClientApi } from "../../relationship.js";

import { createMutationRequests } from "./server/createMutationRequests.js";
import { wrapIfServerError } from "./server/wrapIfServerError.js";

/* @internal */
export function* deleteData(
	config: DataProvider.DeleteConfig,
	requestSelectorMap: RequestSelectorMap
): SagaGenerator<void> {
	const { activityId, dataHolders, details } = config;
	const { instanceId } = details;

	const state = yield* select();
	const activity = yield* select(ActivitySelectors.activityById(activityId));

	if (activity === undefined) {
		throw new Error(`No activity found for id ${activityId}.`);
	}

	if (activity.dataHolders === undefined) {
		throw new Error(`No data holders found for activity ${activityId}.`);
	}

	const mutationDataHolder = activity.dataHolders.find(RelationshipClientApi.MutationDataHolder.isInstance);
	const mutations = mutationDataHolder?.data ?? [];

	let request: DocumentJsonRpc2Request | undefined;

	const activityDataHolder = dataHolders.find(Activity.DataHolder.hasDescriptor(activity.descriptor));

	if (activityDataHolder !== undefined) {
		const childActivity = yield* select(ActivitySelectors.childActivityByInstanceId(activity, instanceId));

		if (childActivity) {
			yield* put(
				ActivityActions.cancelRequested({
					activityIds: [childActivity.id]
				})
			);
			const cancelled = yield* call(ActivitySagas.waitForResponseCancelRequested);

			if (!cancelled) {
				return;
			}
		}

		request = requestSelectorMap.deleteDocument({
			id: "deleteDocumentOperation",
			activityId,
			docRef: instanceId
		})(state);
	}

	try {
		// it is important that the documentOperation is done first, otherwise we can not
		// add links on a newly created document
		const requests: (DocumentJsonRpc2Request | RelationshipJsonRpc2request)[] = request ? [request] : [];
		requests.push(...createMutationRequests(mutations, activityId, state, requestSelectorMap));

		const { language } = LocaleSelectors.locale()(state);
		yield* call(() => Dispatcher.rpc(language, requests));

		yield* put(ActivityActions.reloadData({ activityId }));
	} catch (error) {
		const activityError = yield* call(wrapIfServerError, error);
		yield* put(
			ActivityActions.error({
				activityId: activityId,
				error: activityError,
				operationType: "saving"
			})
		);
	}
}
