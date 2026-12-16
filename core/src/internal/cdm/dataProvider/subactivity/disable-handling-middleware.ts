// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/data-provider
 * @experimental
 */
import type { UnknownAction, MiddlewareAPI } from "redux";

import { StoreFactories, ActivityActions, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import { Commands, FormEngineActions } from "@com.mgmtp.a12.formengine/formengine-core";

import { linkedActivities, isParentCdmActivity } from "./parent-activity.js";

/**
 * Middleware that disables the parent CDM activity when a sub activity is created
 * and enables it again as soon as the sub activity is closed due to commit or
 * cancel.
 *
 * This is done in order to avoid conflicts when writing back the data
 * from the sub to the parent CDM activity.
 */
export const disableHandlingMiddleware = StoreFactories.createMiddleware((api, next, action) => {
	handleDisable(action as UnknownAction, api);

	return next(action);
});

function handleDisable(action: UnknownAction, api: MiddlewareAPI) {
	if (ActivityActions.cancel.match(action) || ActivityActions.commit.done.match(action)) {
		const activityId = ActivityActions.cancel.match(action)
			? action.payload.activityId
			: action.payload.params.activityId;

		const { initiatingActivity, activity } = linkedActivities(activityId)(api.getState());

		if (!activity || !initiatingActivity) {
			return;
		}

		if (isParentCdmActivity(initiatingActivity)) {
			api.dispatch(
				FormEngineActions.command({
					activityId: initiatingActivity.id,
					engineEvent: Commands.setDisabled(false)
				})
			);
		}
	} else if (ActivityActions.push.match(action)) {
		const activity = action.payload.activity;

		const initiatingActivity = ActivitySelectors.activityById(activity?.initiatingActivityId ?? "")(api.getState());

		if (!activity || !initiatingActivity) {
			return;
		}

		if (isParentCdmActivity(initiatingActivity)) {
			api.dispatch(
				FormEngineActions.command({
					activityId: initiatingActivity.id,
					engineEvent: Commands.setDisabled(true)
				})
			);
		}
	}
}
