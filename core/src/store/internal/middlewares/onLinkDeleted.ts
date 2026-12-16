// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Middleware } from "redux";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineEvents } from "../../../models/index.js";
import { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";
import { LinkSelectors } from "../selectors/link.js";
import { ModelSelectors } from "../selectors/model.js";

import { extractEventRowClickParams } from "./helpers/rowClickParams.js";

/**
 * @internal
 */
export const onLinkDeletedMiddleware: Middleware = (store) => (next) => (action) => {
	const result = next(action);

	const params = extractEventRowClickParams(action, RelationshipEngineEvents.DELETE_LINK);

	if (!params) {
		return result;
	}

	const { activityId, documentId, linkId, dataHolderDescriptor } = params;

	const state = store.getState();
	const linkDataHolder = ActivitySelectors.activityPropById(activityId, (activity) =>
		activity.dataHolders
			.filter(RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance)
			.find((candidate) => candidate.descriptor.instanceId === dataHolderDescriptor.instanceId)
	)(state);

	if (!linkDataHolder) {
		return result;
	}

	const sourceEntity = linkDataHolder.slices.sourceEntity;

	if (sourceEntity.docRef === null) {
		return result;
	}

	const { relationshipName, targetRole } = linkDataHolder.slices.uiConfiguration;
	const excludeMode = ModelSelectors.isExcludeMode(activityId, relationshipName)(state);

	const [foundLinkRef, foundLinkDocument] =
		excludeMode && linkId
			? LinkSelectors.link(activityId, linkId)(state)
			: LinkSelectors.linkByParticipants(activityId, {
					relationshipName,
					source: { role: sourceEntity.role, docRef: sourceEntity.docRef },
					target: { role: targetRole, docRef: documentId }
				})(state);

	if (!foundLinkRef) {
		// Stale/duplicate DELETE_LINK dispatch (e.g. a double click): this middleware's own
		// downstream dispatch below is the only code path that removes a link, so a fresh click
		// always finds it here — silently no-op-ing is intentional, not a bug.
		return result;
	}

	// Dispatch the event — linkDeletedSaga handles changelog, DH reload, source entities, and SCDM
	store.dispatch(
		RelationshipEngineActions.Events.linkDeleted({
			activityId,
			linkId: foundLinkRef.id,
			linkRef: foundLinkRef,
			linkDocument: foundLinkDocument
		})
	);

	return result;
};
