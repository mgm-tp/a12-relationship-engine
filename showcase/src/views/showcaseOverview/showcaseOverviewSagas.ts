// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { put, call, select, takeLatest, type SagaGenerator } from "typed-redux-saga";

import { ActivitySagas, ModelSelectors, ActivityActions, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import { OverviewActivity } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { LoggerFactory } from "@com.mgmtp.a12.utils/utils-logging";

import { selectRowReadonly, type SelectRowReadonlyPayload } from "./showcaseOverviewActions.js";

const logger = LoggerFactory.getLogger("ShowcaseOverview");

export function* selectRowReadonlySaga(): SagaGenerator<void> {
	yield* takeLatest(selectRowReadonly, selectRow);
}

function* selectRow(action: Action<SelectRowReadonlyPayload>): SagaGenerator<void> {
	const { instanceId, activityId } = action.payload;
	const activity = yield* select(ActivitySelectors.activityById(activityId));

	if (activity === undefined) {
		throw new Error(`Activity [id: ${activityId}] does not exist in the store anymore.`);
	}

	logger.info("open document");

	if (!OverviewActivity.Data.DocumentListData.isInstance(activity.dataHolders[0].data)) {
		throw new Error(`Activity [id: ${activityId}] does not contain a document list.`);
	}

	const documents = activity.dataHolders[0].data.documents;
	const modelId = documents?.find((item) => item?.id === instanceId)?.modelId;

	if (modelId === undefined) {
		throw new Error(`Cannot find modelId for document ${instanceId}, activity [id: ${activityId}]`);
	}

	const modelGraph = yield* select(ModelSelectors.modelGraph());

	const root = modelGraph.composeDocumentModels.find((cdm) => cdm.modelId === modelId)?.rootDocumentModelId;

	const modelIdToUse = root ? extractModelFromInstance(instanceId) : modelId;

	const activityDescriptor = {
		...activity.descriptor,
		instance: instanceId,
		model: modelIdToUse
	};

	const createActivity = ActivityActions.create({
		activityDescriptor,
		initiatingActivityId: activityId
	});

	yield* call(cancelDocumentActivityIfPresent, activityId, createActivity);
}

function* cancelDocumentActivityIfPresent(
	activityId: string,
	action: Action<ActivityActions.PushPayload>
): SagaGenerator<void> {
	const activity = yield* select(ActivitySelectors.activityById(activityId));

	if (!activity) {
		throw new Error("Expected activity to exist.");
	}

	const activityWithInstance = yield* select(ActivitySelectors.childActivityWithInstance(activity.id));

	if (activityWithInstance) {
		logger.log("cancel document");

		yield* put(
			ActivityActions.cancelRequested({
				activityIds: [activityWithInstance.id],
				replacementActivity: action.payload.activity
			})
		);

		const cancelled = yield* call(ActivitySagas.waitForResponseCancelRequested);

		if (!cancelled) {
			return;
		}
	} else {
		yield* put(action);
	}
}

function extractModelFromInstance(instanceId: string): string {
	return instanceId.split("/")[0];
}
