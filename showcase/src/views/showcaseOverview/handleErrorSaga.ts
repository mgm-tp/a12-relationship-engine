// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { all, put, takeEvery, type SagaGenerator } from "typed-redux-saga";

import { ActivityActions, NotificationActions } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import { JsonRpc2Response } from "@com.mgmtp.a12.dataservices/dataservices-access";

export function* handleErrorSaga(): SagaGenerator<void> {
	yield* takeEvery((anyAction: { type: string }) => ActivityActions.error.match(anyAction), handle);
}

function* handle(action: Action<ActivityActions.ErrorPayload>): SagaGenerator<void> {
	const { activityId, error } = action.payload;
	const addNotificationEffects = [];

	if (typeof error !== "object" || !error || !("errors" in error) || "") {
		return;
	}

	const errors = error.errors;

	if (Array.isArray(errors) && JsonRpc2Response.hasErrors(errors)) {
		for (const rpcError of errors) {
			if (!JsonRpc2Response.error.isInstance(rpcError)) {
				continue;
			}

			const { error } = rpcError;

			if (!JsonRpc2Response.Exception.isInstance(error.data)) {
				continue;
			}

			const notificationAction = NotificationActions.add({
				activityId,
				severity: "error",
				title: {
					key: error.data.title.key,
					defaults: { en: error.data.title.default }
				},
				message: {
					key: error.data.description.key,
					defaults: { en: error.data.description.default }
				}
			});
			addNotificationEffects.push(put(notificationAction));
		}
	}

	yield* all(addNotificationEffects);
}
