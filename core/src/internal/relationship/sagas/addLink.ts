// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */
import { put, call, select, takeLatest, type SagaGenerator } from "typed-redux-saga";

import {
	type Activity,
	ModelSelectors,
	ActivityActions,
	NEW_INSTANCE_IDENTIFIER
} from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import { RelationshipActions } from "../actions.js";
import { Relationship } from "../relationship.js";
import { RelationshipSelectors } from "../selectors.js";
import type { RelationshipDocument } from "../ui/components/api.js";

/** @internal */
export function* addLinkSaga(): SagaGenerator<void> {
	yield* takeLatest(RelationshipActions.Events.linkAdded, handleAddLink);
}

/** @internal */
export function* handleAddLink(
	action: Action<RelationshipActions.Events.AddLinkRequestedPayLoad | RelationshipActions.Events.LinkAddedPayload>
): SagaGenerator<void> {
	const { activityId, candidate, instanceId } = action.payload;

	try {
		const {
			linkRef: {
				linkDescriptor: { relationshipModel: relationshipName }
			}
		} = candidate;

		const duplicatesAllowed = yield* call(isDuplicatesAllowed, relationshipName);

		if (duplicatesAllowed) {
			yield* call(createLink, activityId, instanceId, candidate as Relationship.Candidate);
		} else {
			const mutations = yield* select(
				RelationshipSelectors.mutations({
					activityId,
					relationship: relationshipName
				})
			);

			if (mutations === undefined) {
				throw new Error(`Mutations for relationship ${relationshipName} cannot be found.`);
			}

			const relinkableLink = yield* call(findRelinkableLink, activityId, candidate as Relationship.Candidate);

			if (relinkableLink) {
				yield* put(
					RelationshipActions.Commands.relinkLink({
						activityId,
						link: relinkableLink
					})
				);
				yield* put(
					RelationshipActions.Commands.modifyLink({
						activityId,
						link: {
							...relinkableLink,
							document: candidate.document as RelationshipDocument
						}
					})
				);
			} else {
				yield* call(createLink, activityId, instanceId, candidate as Relationship.Candidate);
			}
		}
	} catch (error) {
		yield* put(ActivityActions.error({ activityId, error, operationType: "loading" }));
	}
}

/** @internal */
export function* isDuplicatesAllowed(relationshipName: string): SagaGenerator<boolean> {
	const model = yield* select(ModelSelectors.modelByName(relationshipName, Relationship.isRelationshipModel));

	if (model === undefined) {
		throw new Error(`No relationship model node can be found for ${relationshipName}`);
	}

	return model.content.duplicatesAllowed;
}

/** @internal */
export function* findRelinkableLink(
	activityId: string,
	candidate: Relationship.Candidate
): SagaGenerator<Relationship.LinkWithDocument | undefined> {
	const {
		linkRef: {
			linkDescriptor: { relationshipModel: relationshipName }
		}
	} = candidate;

	const mutations = yield* select(
		RelationshipSelectors.mutations({
			activityId,
			relationship: relationshipName
		})
	);

	if (mutations === undefined) {
		throw new Error(`Mutations for relationship ${relationshipName} cannot be found.`);
	}

	const relinkableMutation = mutations.find(
		(mutation) =>
			(mutation.mutationState === "removed" || mutation.mutationState === "withdrawn") &&
			Relationship.isLinkDescriptorEqual(mutation.link.linkRef.linkDescriptor, candidate.linkRef.linkDescriptor)
	);

	return relinkableMutation && relinkableMutation.link;
}

function* createLink(activityId: string, instanceId: string, candidate: Relationship.Candidate): SagaGenerator<void> {
	const linkDocument =
		candidate.document.relationship !== undefined
			? candidate.document.relationship
			: yield* call(createLinkDocument, activityId, candidate);

	const baseDocument = { ...candidate.document };
	const document = linkDocument ? { ...baseDocument, relationship: linkDocument } : baseDocument;

	yield* put(
		RelationshipActions.Commands.addLink({
			activityId,
			instanceId,
			candidate: { ...candidate, document }
		})
	);
}

/** @internal */
export function* createLinkDocument(
	activityId: string,
	candidate: Relationship.Candidate
): SagaGenerator<Activity.Data.Document | undefined> {
	const linkDocumentModelName = yield* call(findLinkDocumentModelName, candidate);

	if (!linkDocumentModelName) {
		return undefined;
	}

	return { id: NEW_INSTANCE_IDENTIFIER, modelId: linkDocumentModelName };
}

/** @internal */
export function* findLinkDocumentModelName(candidate: Relationship.Candidate): SagaGenerator<string | null> {
	const {
		linkRef: {
			linkDescriptor: { relationshipModel: relationshipName }
		}
	} = candidate;

	const model = yield* select(ModelSelectors.modelByName(relationshipName, Relationship.isRelationshipModel));

	if (model === undefined) {
		throw new Error(`No relationship model node can be found for ${relationshipName}`);
	}

	return model.content.linkDocumentModel ?? null;
}
