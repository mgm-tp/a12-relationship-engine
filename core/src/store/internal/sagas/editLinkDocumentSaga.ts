// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { SagaGenerator } from "typed-redux-saga";
import { put, call, select, takeEvery } from "typed-redux-saga";

import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import { RelationshipEngineActions } from "../actions.js";
import { LinkSelectors } from "../selectors/link.js";
import { ModelSelectors } from "../selectors/model.js";
import { ThumbnailSelectors } from "../selectors/thumbnail.js";
import { buildOpenLinkFormAction } from "../utils/openLinkFormActivity.js";

import { selectSourceDocRef, selectDropdownDataHolder } from "./helpers/dropdownUtils.js";

export function* editLinkDocumentSaga(): SagaGenerator<void> {
	yield* takeEvery(RelationshipEngineActions.Events.editLinkDocumentRequested, handleEditLinkDocumentRequested);
}

function* handleEditLinkDocumentRequested(
	action: Action<RelationshipEngineActions.Events.EditLinkDocumentRequestedPayload>
): SagaGenerator<void> {
	const { activityId, instanceId, targetDocRef } = action.payload;

	const dropdownHolder = yield* call(selectDropdownDataHolder, activityId, instanceId);

	if (!dropdownHolder) {
		return;
	}

	const { uiConfiguration, sourceEntity } = dropdownHolder.slices;
	const { relationshipName, targetRole } = uiConfiguration;
	const sourceRole = sourceEntity.role;

	const sourceDocRef = yield* call(selectSourceDocRef, activityId, dropdownHolder);

	if (!sourceDocRef) {
		return;
	}

	const linkFormModel = yield* select(ModelSelectors.linkFormModelByName(uiConfiguration.component.linkFormModel));

	if (!linkFormModel) {
		return;
	}

	// Find existing link reference for the edit
	const [linkRef, linkDocument] = yield* select(
		LinkSelectors.linkByParticipants(activityId, {
			relationshipName,
			source: { role: sourceRole, docRef: sourceDocRef },
			target: { role: targetRole, docRef: targetDocRef }
		})
	);

	const { formModel, documentModel } = linkFormModel;

	const thumbnails = yield* select(ThumbnailSelectors.thumbnails(activityId));

	yield* put(
		buildOpenLinkFormAction({
			activityId,
			formModel,
			documentModel,
			sourceDocRef,
			sourceRole,
			relationshipName,
			targetDocRef,
			targetRole,
			linkId: linkRef?.id,
			linkDocRef: linkRef?.id,
			linkDocument,
			singleSelection: true,
			thumbnails
		})
	);
}
