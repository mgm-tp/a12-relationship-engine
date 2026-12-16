// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { SagaGenerator } from "typed-redux-saga";
import { put, call, select, takeEvery } from "typed-redux-saga";

import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import { RelationshipEngineActions } from "../actions.js";
import { ModelSelectors } from "../selectors/model.js";
import type { Changelog } from "../state.js";

import { buildLinkDeletedChange } from "./helpers/buildLinkDeletedChange.js";
import { captureLinkDocRef } from "./helpers/captureLinkDocRef.js";
import { clearRelationshipServerErrors } from "./helpers/clearRelationshipServerErrors.js";
import { enforceSingleSelection } from "./helpers/enforceSingleSelection.js";
import { reloadAndPropagate } from "./helpers/reloadAndPropagate.js";
import { selectAffectedSelectedItemsDataHolders } from "./helpers/selectAffectedSelectedItemsDataHolders.js";

/**
 * Watches for Events.linkAdded and Events.linkDeleted, then orchestrates the
 * full pipeline: changelog write → single-selection enforcement → data holder
 * reload (async wait) → SCDM computation → source entity propagation.
 */
export function* linkLifecycleSaga(): SagaGenerator<void> {
	yield* takeEvery(RelationshipEngineActions.Events.linkAdded, handleLinkAdded);
	yield* takeEvery(RelationshipEngineActions.Events.linkDeleted, handleLinkDeleted);
}

/**
 * Constructs the `Changelog.LinkAdded` change from the event payload and drives the
 * changelog write → single-selection enforcement → reload pipeline.
 */
function* handleLinkAdded(action: Action<RelationshipEngineActions.Events.LinkAddedPayload>): SagaGenerator<void> {
	const { activityId, linkRef, docRef, groupPath, linkDocument, targetDocument, targetDocumentModelName } =
		action.payload;

	// linkId is always keyed from linkRef.id
	const linkAdded: Changelog.LinkAdded = {
		kind: "linkAdded",
		linkId: linkRef.id,
		linkRef,
		linkDocument,
		targetDocument,
		targetDocumentModelName
	};

	yield* put(RelationshipEngineActions.Commands.addChangeLog({ activityId, change: linkAdded }));

	yield* call(clearRelationshipServerErrors, activityId, linkRef.linkDescriptor.relationshipModel);

	yield* call(enforceSingleSelection, activityId, linkRef);

	const affectedLinksDataHolders = yield* call(
		selectAffectedSelectedItemsDataHolders,
		activityId,
		linkRef.linkDescriptor.relationshipModel
	);

	// In exclude mode, skip reloading SelectedItems data holders — drafting-link rows
	// provide immediate visual feedback without a server round-trip.
	const excludeMode = yield* select(ModelSelectors.isExcludeMode(activityId, linkRef.linkDescriptor.relationshipModel));
	const dataHoldersToReload = excludeMode ? [] : affectedLinksDataHolders;

	yield* call(reloadAndPropagate, activityId, dataHoldersToReload, {
		groupPath,
		relationshipName: linkRef.linkDescriptor.relationshipModel,
		docRef
	});
}

function* handleLinkDeleted(action: Action<RelationshipEngineActions.Events.LinkDeletedPayload>): SagaGenerator<void> {
	const { activityId, linkId, linkRef, linkDocument } = action.payload;

	// Step 1: Record changelog entry
	const linkDocRef = yield* call(captureLinkDocRef, activityId, linkId);
	const linkDeleted = buildLinkDeletedChange({ linkId, linkRef, linkDocument, linkDocRef });

	yield* put(RelationshipEngineActions.Commands.addChangeLog({ activityId, change: linkDeleted }));

	yield* call(clearRelationshipServerErrors, activityId, linkRef.linkDescriptor.relationshipModel);

	// Steps 2-5: Reload affected data holders, run SCDM (CDM only), propagate source entities
	const affectedLinksDataHolders = yield* call(
		selectAffectedSelectedItemsDataHolders,
		activityId,
		linkRef.linkDescriptor.relationshipModel
	);

	// In exclude mode, skip reloading SelectedItems data holders — drafting-link rows
	// provide immediate visual feedback without a server round-trip.
	const excludeMode = yield* select(ModelSelectors.isExcludeMode(activityId, linkRef.linkDescriptor.relationshipModel));
	const dataHoldersToReload = excludeMode ? [] : affectedLinksDataHolders;

	yield* call(reloadAndPropagate, activityId, dataHoldersToReload, {});
}
