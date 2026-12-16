// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { SagaGenerator } from "typed-redux-saga";
import { put, call, select, takeEvery } from "typed-redux-saga";

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import { RelationshipEngineActions } from "../actions.js";
import { ChangelogSelectors } from "../selectors/changelog.js";
import { LinkSelectors } from "../selectors/link.js";
import { ModelSelectors } from "../selectors/model.js";
import { ThumbnailSelectors } from "../selectors/thumbnail.js";
import type { Changelog } from "../state.js";
import { nextDraftingLinkId } from "../utils/linkIdAndDocRef.js";
import { buildOpenLinkFormAction } from "../utils/openLinkFormActivity.js";

import { buildLinkDeletedChange } from "./helpers/buildLinkDeletedChange.js";
import { captureLinkDocRef } from "./helpers/captureLinkDocRef.js";
import { selectSourceDocRef, selectDropdownDataHolder } from "./helpers/dropdownUtils.js";
import { enforceSingleSelection } from "./helpers/enforceSingleSelection.js";
import { reloadAndPropagate } from "./helpers/reloadAndPropagate.js";
import { selectAffectedSelectedItemsDataHolders } from "./helpers/selectAffectedSelectedItemsDataHolders.js";

export function* dropdownItemSelectedSaga(): SagaGenerator<void> {
	yield* takeEvery(RelationshipEngineActions.Events.dropdownItemSelected, handleDropdownItemSelected);
}

function* handleDropdownItemSelected(
	action: Action<RelationshipEngineActions.Events.DropdownItemSelectedPayload>
): SagaGenerator<void> {
	const { activityId, instanceId, selectedDocRef } = action.payload;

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

	const pendingAdded = yield* select(
		ChangelogSelectors.pendingAdded(activityId, sourceDocRef, relationshipName, targetRole)
	);
	const persistedDocRef = dropdownHolder.data?.selectedItem?.docRef;

	const linkFormModel = yield* select(ModelSelectors.linkFormModelByName(uiConfiguration.component.linkFormModel));

	if (selectedDocRef && linkFormModel !== undefined) {
		const thumbnails = yield* select(ThumbnailSelectors.thumbnails(activityId));

		yield* put(
			buildOpenLinkFormAction({
				activityId,
				formModel: linkFormModel.formModel,
				documentModel: linkFormModel.documentModel,
				sourceDocRef,
				sourceRole,
				relationshipName,
				targetDocRef: selectedDocRef,
				targetRole,
				singleSelection: true,
				thumbnails
			})
		);

		return;
	}

	const deleteLinkByDocRef = function* (docRef: string): SagaGenerator<void> {
		const [foundLinkRef, foundLinkDocument] = yield* select(
			LinkSelectors.linkByParticipants(activityId, {
				relationshipName,
				source: { role: sourceRole, docRef: sourceDocRef },
				target: { role: targetRole, docRef }
			})
		);

		if (!foundLinkRef) {
			return;
		}

		const linkDocRef = yield* call(captureLinkDocRef, activityId, foundLinkRef.id);
		const linkDeleted = buildLinkDeletedChange({
			linkId: foundLinkRef.id,
			linkRef: foundLinkRef,
			linkDocument: foundLinkDocument,
			linkDocRef
		});

		yield* put(RelationshipEngineActions.Commands.addChangeLog({ activityId, change: linkDeleted }));
	};

	// Remove pending additions (other than the newly selected one)
	for (const addedDocRef of pendingAdded) {
		if (addedDocRef !== selectedDocRef) {
			yield* call(deleteLinkByDocRef, addedDocRef);
		}
	}

	// Remove persisted selection if not already covered by pending
	if (persistedDocRef && !pendingAdded.includes(persistedDocRef) && persistedDocRef !== selectedDocRef) {
		yield* call(deleteLinkByDocRef, persistedDocRef);
	}

	// Resolve affected selected items data holders for the reload pipeline
	const affectedLinksDataHolders = yield* call(selectAffectedSelectedItemsDataHolders, activityId, relationshipName);

	if (selectedDocRef && !pendingAdded.includes(selectedDocRef)) {
		const newLinkId = nextDraftingLinkId(relationshipName);
		const groupPath = yield* select(ModelSelectors.groupPath(activityId, dropdownHolder.descriptor));

		const entities: Array<{ role: string; docRef: string }> = [];

		if (sourceRole && sourceDocRef) {
			entities.push({ role: sourceRole, docRef: sourceDocRef });
		}

		entities.push({ role: targetRole, docRef: selectedDocRef });

		const linkRef = {
			id: newLinkId,
			linkDescriptor: { relationshipModel: relationshipName, entities }
		};

		const excludeMode = yield* select(ModelSelectors.isExcludeMode(activityId, relationshipName));
		const dataHoldersToReload = excludeMode ? [] : affectedLinksDataHolders;

		// In exclude mode, snapshot the target document for drafting-link rendering
		const selectedItem = excludeMode
			? dropdownHolder.data?.availableItems.find((item) => item.docRef === selectedDocRef)
			: undefined;
		const targetDocument = selectedItem?.document;
		const targetDocumentModelName = selectedItem?.documentModelName;

		// No link form is configured: record an empty link document when the relationship requires one
		const relationshipModel = yield* select(ModelSelectors.relationshipModel(relationshipName));
		const linkDocument = relationshipModel?.content.linkDocumentModel ? {} : undefined;

		const linkAdded: Changelog.LinkAdded = {
			kind: "linkAdded",
			linkId: newLinkId,
			linkRef,
			targetDocument,
			targetDocumentModelName,
			linkDocument
		};

		yield* put(RelationshipEngineActions.Commands.addChangeLog({ activityId, change: linkAdded }));

		// Enforce single selection after writing the new linkAdded entry
		yield* call(enforceSingleSelection, activityId, linkRef);

		yield* call(reloadAndPropagate, activityId, dataHoldersToReload, {
			groupPath,
			relationshipName,
			docRef: selectedDocRef
		});
	} else {
		// Clear case (no new selection) — run pipeline for changelog deletions above
		yield* call(reloadAndPropagate, activityId, affectedLinksDataHolders as Activity.DataHolder[], {});
	}
}
