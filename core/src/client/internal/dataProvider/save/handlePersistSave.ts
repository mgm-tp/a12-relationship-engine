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

import { call, put, select, type SagaGenerator } from "typed-redux-saga";

import { ActivitySelectors, LocaleSelectors, type DataProvider } from "@com.mgmtp.a12.client/client-core";

import { reportRelationshipServerErrors } from "../../../../store/internal/sagas/helpers/reportRelationshipServerErrors.js";
import {
	correlateLinkRequests,
	toRelationshipServerErrors
} from "../../../../store/internal/utils/toRelationshipServerErrors.js";
import type { RequestSelectorMapNG as RERequestSelectorMap } from "../../requestSelectorMap.js";

import { resolveSavedRootDocRef } from "./documentResolvers.js";
import { finalizeSave } from "./finalizeSave.js";
import { buildLinkRequests, dispatchSaveRequests, buildDocumentRequests } from "./saveRequestBuilders.js";
import type { SaveState } from "./types.js";
import { wrapIfServerError } from "./wrapIfServerError.js";

export function* handlePersistSave(
	params: DataProvider.SaveConfig,
	saveState: Extract<SaveState, { kind: "persist" }>,
	requestSelectorMap: RERequestSelectorMap
): SagaGenerator<void> {
	const locale = yield* select(LocaleSelectors.locale());
	const { requests: documentRequests, docRefPlaceholders } = yield* call(
		buildDocumentRequests,
		saveState.activityId,
		saveState.effectiveChanges,
		locale,
		requestSelectorMap
	);
	const linkRequests = yield* call(
		buildLinkRequests,
		saveState.activityId,
		saveState.effectiveChanges,
		docRefPlaceholders,
		requestSelectorMap
	);
	// Order is load-bearing: a newly-created child document's docAdded must precede its linkAdded
	// so DataServices can resolve the link's entity references.
	const requests = [...documentRequests, ...linkRequests];
	const activityDescriptor = yield* select(
		ActivitySelectors.activityPropById(saveState.activityId, (a) => a.descriptor)
	);
	let instance: string | undefined;

	if (requests.length > 0) {
		let responses: unknown[];

		try {
			responses = yield* call(dispatchSaveRequests, locale.language, requests);
		} catch (error) {
			const shown = yield* call(
				reportRelationshipServerErrors,
				saveState.activityId,
				toRelationshipServerErrors(
					error,
					correlateLinkRequests(requests, activityDescriptor?.instance),
					locale.language
				)
			);

			if (shown) {
				yield* put(params.details.saving.failed({}));
			} else {
				yield* put(params.details.saving.failed(wrapIfServerError(error) as object));
			}

			return;
		}

		instance = resolveSavedRootDocRef(docRefPlaceholders, responses, activityDescriptor?.instance);
	}

	yield* call(finalizeSave, params, saveState.activityId, {
		parentActivityId: saveState.parentActivityId,
		instance
	});
}
