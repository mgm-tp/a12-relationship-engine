// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdd
 * @experimental
 */

import { Activity, StoreFactories, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import { Commands, FormEngineActions } from "@com.mgmtp.a12.formengine/formengine-core";

import { isSetDgCl } from "../../../documentGraph/redux/dhReducersImpl.js";
import { DgActions } from "../../../documentGraph/redux/index.js";

/**
 * Middleware to update the DG changelog based on FE actions.
 * - When entering a detached repeat, begin a new transaction
 * - When applying changes in a detached repeat, commit transaction
 * - When cancelling changes in a detached repeat, rollback transaction
 */
const cdmFormEngineChangeLogMiddleware = StoreFactories.createMiddleware((api, next, action) => {
	if (
		(FormEngineActions.event.match(action) || FormEngineActions.command.match(action)) &&
		isDgActivity(action.payload.activityId)(api.getState())
	) {
		const activityId = action.payload.activityId;

		if (Commands.pushBackup.match(action.payload.engineEvent)) {
			api.dispatch(
				DgActions.beginTransaction({
					activityId,
					id: "repeat"
				})
			);
		} else if (Commands.dropBackup.match(action.payload.engineEvent)) {
			api.dispatch(
				DgActions.endTransaction({
					activityId,
					outcome: action.payload.engineEvent.payload.trigger === "apply" ? "commit" : "rollback",
					setDirty: action.payload.engineEvent.payload.trigger === "apply" ? true : undefined
				})
			);
		}
	}

	return next(action);
});

const isDgActivity = (activityId: string) => (state: object) => {
	const activity = ActivitySelectors.activityById(activityId)(state);
	const dataHolder = Activity.findDefaultDataHolder(activity);

	return isSetDgCl(dataHolder?.data);
};

export default cdmFormEngineChangeLogMiddleware;
