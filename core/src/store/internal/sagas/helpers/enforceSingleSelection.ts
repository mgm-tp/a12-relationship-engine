// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { put, call, select } from "typed-redux-saga";
import type { SagaGenerator } from "typed-redux-saga";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import type { Relationship as RelationshipApi } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { RelationshipEngineActions } from "../../actions.js";
import { RelationshipEngineDataHolder } from "../../dataHolder.js";
import { ChangelogSelectors } from "../../selectors/changelog.js";
import { LinkSelectors } from "../../selectors/link.js";
import { findDistinctTargetEntity } from "../../utils/linkParticipantPredicate.js";

import { buildLinkDeletedChange } from "./buildLinkDeletedChange.js";
import { captureLinkDocRef } from "./captureLinkDocRef.js";
import { selectSourceDocRef } from "./dropdownUtils.js";

/**
 * Enforces single-selection constraints for dropdown-based relationships.
 *
 * After a linkAdded changelog entry is written, this helper checks whether
 * the activity has a dropdown data holder (indicating a single-selection
 * relationship). If so, it removes all other pending additions and the
 * persisted selection by writing linkDeleted changelog entries.
 *
 */
export function* enforceSingleSelection(activityId: string, linkRef: RelationshipApi.LinkRef): SagaGenerator<void> {
	const dropdownHolder = (yield* select(
		ActivitySelectors.activityPropById(activityId, (activity) =>
			activity.dataHolders.find(RelationshipEngineDataHolder.DropdownSelectionDataHolder.isInstance)
		)
	)) as RelationshipEngineDataHolder.DropdownSelectionDataHolder | undefined;

	if (!dropdownHolder) {
		return;
	}

	const { uiConfiguration, sourceEntity } = dropdownHolder.slices;
	const { relationshipName, targetRole } = uiConfiguration;
	const sourceRole = sourceEntity.role;

	const sourceDocRef = yield* selectSourceDocRef(activityId, dropdownHolder);

	if (!sourceDocRef) {
		return;
	}

	const justAddedTarget = findDistinctTargetEntity(
		linkRef.linkDescriptor.entities,
		(e) => e.docRef === sourceDocRef && e.role === sourceRole,
		(e) => e.role === targetRole
	)?.docRef;

	if (!justAddedTarget) {
		return;
	}

	const pendingAdded = yield* select(
		ChangelogSelectors.pendingAdded(activityId, sourceDocRef, relationshipName, targetRole)
	);

	// Remove all other pending additions (enforce single-selection)
	for (const addedDocRef of pendingAdded) {
		if (addedDocRef !== justAddedTarget) {
			const [existingLinkRef, existingLinkDocument] = yield* select(
				LinkSelectors.linkByParticipants(activityId, {
					relationshipName,
					source: { role: sourceRole, docRef: sourceDocRef },
					target: { role: targetRole, docRef: addedDocRef }
				})
			);

			if (!existingLinkRef) {
				continue; // No persisted link found — nothing to delete
			}

			const linkDocRef = yield* call(captureLinkDocRef, activityId, existingLinkRef.id);
			const linkDeleted = buildLinkDeletedChange({
				linkId: existingLinkRef.id,
				linkRef: existingLinkRef,
				linkDocument: existingLinkDocument,
				linkDocRef
			});

			yield* put(RelationshipEngineActions.Commands.addChangeLog({ activityId, change: linkDeleted }));
		}
	}

	// Remove persisted selection if it's not the just-added target
	const persistedDocRef = dropdownHolder.data?.selectedItem?.docRef;

	if (persistedDocRef && !pendingAdded.includes(persistedDocRef) && persistedDocRef !== justAddedTarget) {
		const [existingLinkRef, existingLinkDocument] = yield* select(
			LinkSelectors.linkByParticipants(activityId, {
				relationshipName,
				source: { role: sourceRole, docRef: sourceDocRef },
				target: { role: targetRole, docRef: persistedDocRef }
			})
		);

		if (existingLinkRef) {
			const linkDocRef = yield* call(captureLinkDocRef, activityId, existingLinkRef.id);
			const linkDeleted = buildLinkDeletedChange({
				linkId: existingLinkRef.id,
				linkRef: existingLinkRef,
				linkDocument: existingLinkDocument,
				linkDocRef
			});

			yield* put(RelationshipEngineActions.Commands.addChangeLog({ activityId, change: linkDeleted }));
		}
	}
}
