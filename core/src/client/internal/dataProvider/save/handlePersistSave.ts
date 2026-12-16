// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { call, put, select, type SagaGenerator } from "typed-redux-saga";

import {
	ActivityActions,
	ActivitySelectors,
	LocaleSelectors,
	type DataProvider
} from "@com.mgmtp.a12.client/client-core";

import { reportRelationshipServerErrors } from "../../../../store/internal/sagas/helpers/reportRelationshipServerErrors.js";
import {
	correlateLinkRequests,
	toRelationshipServerErrors
} from "../../../../store/internal/utils/toRelationshipServerErrors.js";
import type { RequestSelectorMapNG as RERequestSelectorMap } from "../../requestSelectorMap.js";

import { resolveSavedRootDocRef } from "./documentResolvers.js";
import { finalizeSave } from "./finalizeSave.js";
import { buildLinkRequests, dispatchSaveRequests, buildDocumentRequests } from "./saveRequestBuilders.js";
import { toActivityError } from "./toActivityError.js";
import { isUniqueConstraintViolation, toUniqueConstraintError } from "./toUniqueConstraintError.js";
import type { SaveState } from "./types.js";

export function* handlePersistSave(
	params: DataProvider.SaveConfig,
	saveState: Extract<SaveState, { kind: "persist" }>,
	requestSelectorMap: RERequestSelectorMap
): SagaGenerator<void> {
	// Clearing unconditionally up front means whatever happens afterward — a fresh error or nothing
	// on success — is correct by construction, with no "did this persist" bookkeeping needed.
	const activityError = yield* select(ActivitySelectors.error(saveState.activityId));

	if (isUniqueConstraintViolation(activityError)) {
		yield* put(ActivityActions.clearError({ activityId: saveState.activityId }));
	}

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
			const uniqueConstraintError = toUniqueConstraintError(error, locale.language);

			if (uniqueConstraintError) {
				yield* put(params.details.saving.failed(uniqueConstraintError as object));

				return;
			}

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
				yield* put(params.details.saving.failed(toActivityError(error) as object));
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
