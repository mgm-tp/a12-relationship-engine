/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

/**
 * @packageDocumentation
 * @module relationship
 */

import { call, put, select, type SagaGenerator } from "typed-redux-saga";

import { ActivitySelectors, type DataProvider } from "@com.mgmtp.a12.client/client-core";
import type { JsonRpc2Request } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { reportLegacyRelationshipServerErrors } from "./reportLegacyRelationshipServerErrors.js";
import { correlateLinkRequests, toRelationshipServerErrors } from "./toRelationshipServerErrors.js";
import { wrapIfServerError } from "./wrapIfServerError.js";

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

	const activityError = yield* call(wrapIfServerError, error);
	yield* put(saving.failed(activityError as {}));
}
