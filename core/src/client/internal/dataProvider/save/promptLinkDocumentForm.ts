// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { put, race, take, select, call, type SagaGenerator } from "typed-redux-saga";

import { ActivityActions, ActivitySelectors, LocaleSelectors } from "@com.mgmtp.a12.client/client-core";
import type { Activity } from "@com.mgmtp.a12.client/client-core";

import { Changelog } from "../../../../store/index.js";
import { ModelSelectors } from "../../../../store/index.js";
import { ThumbnailSelectors } from "../../../../store/index.js";
import { buildOpenLinkFormAction } from "../../../../store/index.js";
import { RelationshipEngineActions } from "../../../../store/index.js";
import { reportRelationshipServerErrors } from "../../../../store/internal/sagas/helpers/reportRelationshipServerErrors.js";

/**
 * The changelog is left untouched on abort so the user can retry the save.
 * @internal
 */
export function* promptLinkDocumentForm(
	activityId: string,
	missing: Changelog.LinkAdded[]
): SagaGenerator<"confirmed" | "cancelled" | Activity.Error.InternalClient> {
	for (const entry of missing) {
		const result = yield* promptSingleLinkDocument(activityId, entry);

		if (result !== "confirmed") {
			return result;
		}
	}

	return "confirmed";
}

function* promptSingleLinkDocument(
	activityId: string,
	entry: Changelog.LinkAdded
): SagaGenerator<"confirmed" | "cancelled" | Activity.Error.InternalClient> {
	const relationshipName = entry.linkRef.linkDescriptor.relationshipModel;

	const resolved = yield* select(ModelSelectors.resolvedLinkFormModel(activityId, entry));

	if (!resolved) {
		const errorText = `No link form is configured for relationship "${relationshipName}"; the required link document cannot be collected.`;

		return yield* reportLinkFormError(activityId, relationshipName, errorText);
	}

	const { formModel, documentModel, sourceRole } = resolved;

	const sourceEntity = entry.linkRef.linkDescriptor.entities.find((e) => e.role === sourceRole);
	const targetEntity = entry.linkRef.linkDescriptor.entities.find((e) => e.role !== sourceRole);

	if (!sourceEntity || !targetEntity) {
		const errorText = `Link descriptor for relationship "${relationshipName}" is missing its source or target entity; the required link document cannot be collected.`;

		return yield* reportLinkFormError(activityId, relationshipName, errorText);
	}

	const thumbnails = yield* select(ThumbnailSelectors.thumbnails(activityId));

	// Open the link form dialog. We pass `linkId: entry.linkId` so
	// DynamicLinkFormDataProvider dispatches a `linkDocChanged` (not a new `linkAdded`).
	yield* put(
		buildOpenLinkFormAction({
			activityId,
			formModel,
			documentModel,
			sourceDocRef: sourceEntity.docRef,
			sourceRole: sourceEntity.role,
			relationshipName,
			targetDocRef: targetEntity.docRef,
			targetRole: targetEntity.role,
			linkId: entry.linkId,
			singleSelection: true,
			thumbnails
		})
	);

	// After ActivityActions.create is reduced, find the newly created child activity.
	// We match by initiatingActivityId + dynamicLinkForm + selectedLinkId.
	const childActivity = yield* select((state) => {
		const activities = ActivitySelectors.activities()(state);

		return Object.values(activities).find(
			(a) =>
				a !== undefined &&
				a.initiatingActivityId === activityId &&
				a.descriptor.dynamicLinkForm === "true" &&
				a.descriptor.selectedLinkId === entry.linkId
		);
	});

	const childActivityId = childActivity?.id;

	// Wait for either the link doc being confirmed or the dialog being cancelled. The link form
	// merges its changelog into this activity, so that merge is the confirmation.
	const { cancelled } = yield* race({
		confirmed: take(
			(a: unknown) =>
				RelationshipEngineActions.Commands.mergeChangelog.match(a) &&
				a.payload.activityId === activityId &&
				a.payload.changes.some(
					(change) => Changelog.LinkDocChanged.isInstance(change) && change.linkId === entry.linkId
				)
		),
		cancelled: take((a: unknown) => ActivityActions.cancel.match(a) && a.payload.activityId === childActivityId)
	});

	return cancelled ? "cancelled" : "confirmed";
}

/** The widget this message pins to is not guaranteed to exist, so it also travels on `saving.failed`. */
function* reportLinkFormError(
	activityId: string,
	relationshipName: string,
	errorText: string
): SagaGenerator<Activity.Error.InternalClient> {
	const locale = yield* select(LocaleSelectors.locale());
	const shown = yield* call(reportRelationshipServerErrors, activityId, [
		{ relationshipName, errorText, language: locale.language }
	]);

	return shown ? { errorCode: "INTERNAL_CLIENT_ERROR" } : { errorCode: "INTERNAL_CLIENT_ERROR", message: errorText };
}
