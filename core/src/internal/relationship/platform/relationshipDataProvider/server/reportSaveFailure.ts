// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import { call, put, select, type SagaGenerator } from "typed-redux-saga";

import { ActivitySelectors, type DataProvider } from "@com.mgmtp.a12.client/client-core";
import type { JsonRpc2Request } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { reportLegacyRelationshipServerErrors } from "./reportLegacyRelationshipServerErrors.js";
import { toActivityError } from "./toActivityError.js";
import { correlateLinkRequests, toRelationshipServerErrors } from "./toRelationshipServerErrors.js";
import { toUniqueConstraintError } from "./toUniqueConstraintError.js";

/**
 * Reports a relationship error on the form element that displays it, correlated against
 * the requests actually dispatched for the failed save; anything that cannot be placed
 * there keeps the previous behaviour, so the save still fails visibly.
 * @internal
 */
export function* reportSaveFailure(
	activityId: string,
	error: unknown,
	dispatchedRequests: readonly JsonRpc2Request[],
	language: string,
	saving: DataProvider.SaveDataActionPayload["saving"]
): SagaGenerator<void> {
	const uniqueConstraintError = toUniqueConstraintError(error, language);

	if (uniqueConstraintError) {
		yield* put(saving.failed(uniqueConstraintError as {}));

		return;
	}

	const rootDocRef = yield* select(
		ActivitySelectors.activityPropById(activityId, (activity) => activity.descriptor.instance)
	);
	const shown = yield* call(
		reportLegacyRelationshipServerErrors,
		activityId,
		toRelationshipServerErrors(error, correlateLinkRequests(dispatchedRequests, rootDocRef), language)
	);

	if (shown) {
		yield* put(saving.failed({}));

		return;
	}

	const activityError = yield* call(toActivityError, error);
	yield* put(saving.failed(activityError as {}));
}
