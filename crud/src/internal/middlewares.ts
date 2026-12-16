// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Middleware } from "redux";

import { ActivityActions } from "@com.mgmtp.a12.client/client-core";
import { Events, FormEngineActions } from "@com.mgmtp.a12.formengine/formengine-core";

import { EventNames } from "./events.js";

const cancelEvent = new RegExp(`${EventNames.FORM_CANCEL}`);
const saveEvent = new RegExp(`^${EventNames.FORM_SAVE}$`);
const commitEvent = new RegExp(`(${EventNames.FORM_SUBMIT}|${EventNames.FORM_SUBMIT_SAVE})`);

/** @internal */
export const crudMiddlewareWithoutValidation: Middleware = (api) => (next) => (action) => {
	const result = next(action);

	if (!FormEngineActions.event.match(action) || !Events.eventButton.match(action.payload.engineEvent)) {
		return result;
	}

	const eventButton = action.payload.engineEvent.payload.name;

	if (saveEvent.test(eventButton)) {
		api.dispatch(ActivityActions.save.started({ activityId: action.payload.activityId }));
	} else if (commitEvent.test(eventButton)) {
		api.dispatch(
			ActivityActions.commit.started({
				activityId: action.payload.activityId
			})
		);
	} else if (cancelEvent.test(eventButton)) {
		api.dispatch(
			ActivityActions.cancelRequested({
				activityIds: [action.payload.activityId]
			})
		);
	}

	return result;
};
