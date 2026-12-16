// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Middleware } from "redux";

import { ModelPath } from "@com.mgmtp.a12.base/base-model-api";
import { Activity, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineEvents } from "../../../models/index.js";
import { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";
import { ChangelogSelectors } from "../selectors/changelog.js";
import { ModelSelectors } from "../selectors/model.js";
import { ThumbnailSelectors } from "../selectors/thumbnail.js";
import { nextDraftingLinkId } from "../utils/linkIdAndDocRef.js";
import { buildOpenLinkFormAction } from "../utils/openLinkFormActivity.js";

import { extractEventRowClickParams } from "./helpers/rowClickParams.js";

/**
 * @internal
 */
export const onLinkAddedRequestedMiddleware: Middleware = (store) => (next) => (action) => {
	const result = next(action);

	const params = extractEventRowClickParams(action, RelationshipEngineEvents.ADD_LINK);

	if (!params) {
		return result;
	}

	const { activityId, documentId, dataHolderDescriptor } = params;

	const dataHolder = ActivitySelectors.activityPropById(activityId, (a) =>
		a.dataHolders
			.filter(RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance)
			.find(Activity.DataHolder.hasDescriptor(dataHolderDescriptor))
	)(store.getState());

	const document = dataHolder?.data?.documents.find((b) => b?.id === documentId);

	if (!dataHolder || !document) {
		return result;
	}

	const { relationshipName, targetRole } = dataHolder.slices.uiConfiguration;

	const sourceEntityDocRef = dataHolder.slices.sourceEntity.docRef;

	if (!sourceEntityDocRef) {
		throw new Error("Invalid source entity");
	}

	const relationshipModel = ModelSelectors.relationshipModel(relationshipName)(store.getState());
	const duplicatesAllowed = relationshipModel?.content.duplicatesAllowed === true;

	if (
		!duplicatesAllowed &&
		ChangelogSelectors.lifecycleStatesByDoc(
			activityId,
			sourceEntityDocRef,
			relationshipName,
			targetRole
		)(store.getState()).added.includes(documentId)
	) {
		return result;
	}

	const groupPath = ModelSelectors.groupPath(activityId, dataHolderDescriptor)(store.getState());

	const linkForm = ModelSelectors.linkFormModel(activityId, dataHolderDescriptor)(store.getState());

	if (linkForm !== undefined) {
		const thumbnails = ThumbnailSelectors.thumbnails(activityId)(store.getState());

		store.dispatch(
			buildOpenLinkFormAction({
				activityId,
				formModel: linkForm.formModel,
				documentModel: linkForm.documentModel,
				sourceDocRef: sourceEntityDocRef,
				sourceRole: dataHolder.slices.sourceEntity.role,
				relationshipName,
				targetDocRef: documentId,
				targetRole,
				groupPath: groupPath && ModelPath.toString(groupPath),
				thumbnails
			})
		);
	} else {
		// Dispatch on link added directly
		const newLinkId = nextDraftingLinkId(relationshipName);

		// In exclude mode, snapshot the target document so it can be rendered as a drafting row
		const excludeMode = ModelSelectors.isExcludeMode(activityId, relationshipName)(store.getState());
		const targetDocument = excludeMode ? document : undefined;
		const targetDocumentModelName = excludeMode ? document.modelId : undefined;

		// No link form is configured: record an empty link document when the relationship requires one
		const linkDocument = relationshipModel?.content.linkDocumentModel ? {} : undefined;

		store.dispatch(
			RelationshipEngineActions.Events.linkAdded({
				activityId,
				linkRef: {
					id: newLinkId,
					linkDescriptor: {
						relationshipModel: relationshipName,
						entities: [
							{ role: dataHolder.slices.sourceEntity.role, docRef: sourceEntityDocRef },
							{ role: targetRole, docRef: documentId }
						]
					}
				},
				groupPath,
				docRef: documentId,
				targetDocument,
				targetDocumentModelName,
				linkDocument
			})
		);
	}

	return result;
};
