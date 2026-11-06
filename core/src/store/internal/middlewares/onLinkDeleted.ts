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
