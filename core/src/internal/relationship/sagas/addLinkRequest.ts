// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */
import { put, call, takeLatest, type SagaGenerator } from "typed-redux-saga";

import { ActivityActions } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import type { Relationship as RelationshipServerApi } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { assertObject } from "../../shared/assertion.js";
import { RelationshipActions } from "../actions.js";
import type { Relationship } from "../relationship.js";
import { removeModelNameFromEntities } from "../shared.js";

import {
	handleAddLink,
	createLinkDocument,
	findRelinkableLink,
	isDuplicatesAllowed,
	findLinkDocumentModelName
} from "./addLink.js";

/** @internal */
export function* addLinkRequestedSaga(): SagaGenerator<void> {
	yield* takeLatest(RelationshipActions.Events.addLinkRequested, handleAddLinkRequested);
}

function* handleAddLinkRequested(
	action: Action<RelationshipActions.Events.AddLinkRequestedPayLoad>
): SagaGenerator<void> {
	const { activityId, instanceId } = action.payload;

	const candidate: Relationship.Candidate = {
		...(action.payload.candidate as Relationship.Candidate),
		linkRef: {
			...action.payload.candidate.linkRef,
			linkDescriptor: removeModelNameFromEntities(action.payload.candidate.linkRef.linkDescriptor)
		} as RelationshipServerApi.LinkRef
	};

	const linkDocumentModelName = yield* call(findLinkDocumentModelName, candidate);

	if (!linkDocumentModelName) {
		yield* call(handleAddLink, action);

		return;
	}

	try {
		const duplicatesAllowed = yield* call(isDuplicatesAllowed, candidate.linkRef.linkDescriptor.relationshipModel);
		let linkDocument: object | undefined;

		if (duplicatesAllowed) {
			linkDocument = yield* call(createLinkDocument, activityId, candidate);
		} else {
			const relinkableLink = yield* call(findRelinkableLink, activityId, candidate);
			linkDocument = relinkableLink
				? (relinkableLink.document.relationship as object)
				: yield* call(createLinkDocument, activityId, candidate);
		}

		assertObject(linkDocument);
		const editLink: Relationship.LinkWithDocument = {
			document: {
				...candidate.document,
				relationship: linkDocument
			},
			linkRef: {
				linkDescriptor: candidate.linkRef.linkDescriptor,
				id: "TMP_EDIT_LINK"
			}
		};

		yield* put(
			RelationshipActions.Commands.setEditLink({
				activityId,
				instanceId,
				link: editLink
			})
		);
	} catch (error) {
		yield* put(ActivityActions.error({ activityId, error, operationType: "loading" }));
	}
}
