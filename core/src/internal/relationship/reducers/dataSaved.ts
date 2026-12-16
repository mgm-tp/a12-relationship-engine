// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import { type Activity, NEW_INSTANCE_IDENTIFIER } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import type { FormActivity } from "@com.mgmtp.a12.formengine/formengine-core";

import type { RelationshipActions } from "../actions.js";
import { DocumentProcessors } from "../platform/document-processor.js";
import { Relationship as RelationshipClientApi } from "../relationship.js";

import { handleSetCandidatePage } from "./setCandidatePage.js";
import { handleSetCandidates } from "./setCandidates.js";
import { handleSetLinkPage } from "./setLinkPage.js";
import { handleSetLinks } from "./setLinks.js";

/**
 * Updates dataholders after a document was changed/created
 *
 * - Update the default dataholder if needed
 * - Update candidate/link dataholders with new server data
 * - Reset mutation dataholder
 *
 * @internal
 */
export function handleDataSaved(
	dhs: Activity.DataHolder[],
	{ payload }: Action<RelationshipActions.Commands.DataSavedPayload>,
	defaultDh?: Activity.DataHolder
): Activity.DataHolder[] {
	return dhs.map((dh) =>
		defaultDh === dh
			? applyDocumentChangeToDefaultDh(dh, payload)
			: RelationshipClientApi.CandidateDataHolder.isInstance(dh)
				? setCandidates(dh, payload)
				: RelationshipClientApi.LinkDataHolder.isInstance(dh)
					? setLinks(dh, payload)
					: RelationshipClientApi.MutationDataHolder.isInstance(dh)
						? { ...dh, data: [], dirty: false }
						: dh
	);
}

function applyDocumentChangeToDefaultDh(
	dh: Activity.DataHolder,
	{ documentId, documentModel }: RelationshipActions.Commands.DataSavedPayload
): Activity.DataHolder {
	return {
		...dh,
		loadingState: "loaded",
		error: undefined, // reset error in case we stay in the form
		busy: false,
		data: documentId
			? {
					...dh.data,
					document: {
						...DocumentProcessors.postLoad((dh.data as FormActivity.Data.SingleDocumentData).document, documentModel),
						id: documentId
					}
				}
			: dh.data
	};
}

function setCandidates(
	dh: Activity.DataHolder<RelationshipClientApi.CandidateInstance>,
	savePayload: RelationshipActions.Commands.DataSavedPayload
): Activity.DataHolder<RelationshipClientApi.CandidateInstance> {
	const { candidatePayloads, setPagePayloads } = savePayload;
	const payload = candidatePayloads?.find((p) =>
		RelationshipClientApi.CandidateDataHolder.isInstanceById(p.instanceId)(dh)
	);

	const updatedDh = updateSourceEntityDocRefIfNotSet(dh, savePayload);
	const newCandidatesDh = payload ? handleSetCandidates(updatedDh, payload) : updatedDh;

	const pagePayload = setPagePayloads?.find((p) =>
		RelationshipClientApi.CandidateDataHolder.isInstanceById(p.instanceId)(dh)
	);

	return pagePayload?.type === "candidate" ? handleSetCandidatePage(newCandidatesDh, pagePayload) : newCandidatesDh;
}

function setLinks(
	dh: Activity.DataHolder<RelationshipClientApi.LinkInstance>,
	savePayload: RelationshipActions.Commands.DataSavedPayload
): Activity.DataHolder<RelationshipClientApi.LinkInstance> {
	const { linkPayloads, setPagePayloads } = savePayload;
	const payload = linkPayloads?.find((p) => RelationshipClientApi.LinkDataHolder.isInstanceById(p.instanceId)(dh));

	const updatedDh = updateSourceEntityDocRefIfNotSet(dh, savePayload);
	const newLinksDh = payload ? handleSetLinks(updatedDh, payload) : updatedDh;

	const pagePayload = setPagePayloads?.find((p) =>
		RelationshipClientApi.LinkDataHolder.isInstanceById(p.instanceId)(dh)
	);

	return pagePayload?.type === "link" ? handleSetLinkPage(newLinksDh, pagePayload) : newLinksDh;
}

function updateSourceEntityDocRefIfNotSet<T extends Pick<RelationshipClientApi.LinkInstance, "sourceEntity">>(
	dh: Activity.DataHolder<T>,
	savePayload: RelationshipActions.Commands.DataSavedPayload
) {
	if (dh.data && dh.data.sourceEntity.docRef === NEW_INSTANCE_IDENTIFIER && savePayload.documentId) {
		return {
			...dh,
			data: {
				...dh.data,
				sourceEntity: {
					...dh.data.sourceEntity,
					docRef: savePayload.documentId
				}
			}
		};
	}

	return dh;
}
