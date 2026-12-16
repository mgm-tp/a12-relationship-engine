// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { call, select, type SagaGenerator } from "typed-redux-saga";

import { Dispatcher } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { Relationship as RelationshipServerApi } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { Changelog } from "../../../../store/index.js";
import { isDraftingDocRef } from "../../../../store/index.js";
import { A12InternalConstants } from "../../constants.js";
import type { RequestSelectorMapNG as RERequestSelectorMap } from "../../requestSelectorMap.js";

import { getDocument, getLinkDocument } from "./documentResolvers.js";
import type { SaveRequest, DocRefPlaceholders } from "./types.js";

export function collectChangedDocRefs(effectiveChanges: readonly Changelog.Change[]): string[] {
	const docRefs = new Set<string>();

	for (const change of effectiveChanges) {
		if (Changelog.DocChanged.isInstance(change)) {
			docRefs.add(change.docRef);
		}
	}

	return [...docRefs];
}

export function* buildDocumentRequests(
	activityId: string,
	effectiveChanges: readonly Changelog.Change[],
	locale: { language: string },
	requestSelectorMap: RERequestSelectorMap
): SagaGenerator<{
	requests: SaveRequest[];
	docRefPlaceholders: DocRefPlaceholders;
}> {
	const requests: SaveRequest[] = [];
	const docRefPlaceholders: DocRefPlaceholders = {};
	const changedDocumentReferences = collectChangedDocRefs(effectiveChanges);

	for (const docRef of changedDocumentReferences) {
		const [document, documentModelName] = yield* call(getDocument, activityId, docRef);

		if (isDraftingDocRef(docRef)) {
			const requestId = toAddDocumentRequestId(docRef);
			docRefPlaceholders[docRef] = requestId;
			requests.push(
				yield* select(
					requestSelectorMap.addDocument({ activityId, id: requestId, modelId: documentModelName, document })
				)
			);
		} else {
			requests.push(
				yield* select(requestSelectorMap.modifyDocument({ activityId, id: `modify_${docRef}`, docRef, document }))
			);
		}
	}

	const addedDocuments = effectiveChanges.filter((change): change is Changelog.DocAdded =>
		Changelog.DocAdded.isInstance(change)
	);

	for (const addedDocument of addedDocuments) {
		const [document, documentModelName] = yield* call(getDocument, activityId, addedDocument.docRef);
		const requestId = toAddDocumentRequestId(addedDocument.docRef);
		docRefPlaceholders[addedDocument.docRef] = requestId;
		requests.push(
			yield* select(requestSelectorMap.addDocument({ activityId, id: requestId, modelId: documentModelName, document }))
		);
	}

	// docRemoved is not supported by CDM operation therefore skipped here.

	return { requests, docRefPlaceholders };
}

export function* buildLinkRequests(
	activityId: string,
	effectiveChanges: readonly Changelog.Change[],
	docRefPlaceholders: DocRefPlaceholders,
	requestSelectorMap: RERequestSelectorMap
): SagaGenerator<SaveRequest[]> {
	const requests: SaveRequest[] = [];

	for (const change of effectiveChanges) {
		if (Changelog.LinkAdded.isInstance(change)) {
			const preparedLinkDocument = yield* call(getLinkDocument, activityId, change);
			const linkRef = replaceNewDocRefsWithSpEL(change.linkRef, docRefPlaceholders);
			requests.push(
				yield* select(
					requestSelectorMap.addLink({ activityId, id: linkRef.id, linkRef, linkDocument: preparedLinkDocument })
				)
			);
		} else if (Changelog.LinkDeleted.isInstance(change)) {
			requests.push(
				yield* select(requestSelectorMap.deleteLink({ activityId, id: change.linkRef.id, linkRef: change.linkRef }))
			);
		} else if (Changelog.LinkDocChanged.isInstance(change)) {
			const preparedLinkDocument = yield* call(getLinkDocument, activityId, change);
			requests.push(
				yield* select(
					requestSelectorMap.modifyLink({
						activityId,
						id: change.linkRef.id,
						linkRef: change.linkRef,
						linkDocument: preparedLinkDocument
					})
				)
			);
		}
	}

	return requests;
}

export function* dispatchSaveRequests(language: string, requests: SaveRequest[]): SagaGenerator<unknown[]> {
	return yield* call(() => Dispatcher.rpc(language, requests));
}

export function toAddDocumentRequestId(docRef: string): string {
	return `${A12InternalConstants.ADD_DOC_OPERATION}${docRef.replace(/[_-]/g, "")}`;
}

export function replaceNewDocRefsWithSpEL(
	linkRef: RelationshipServerApi.LinkRef,
	docRefPlaceholders: DocRefPlaceholders
): RelationshipServerApi.LinkRef {
	return {
		...linkRef,
		linkDescriptor: {
			...linkRef.linkDescriptor,
			entities: linkRef.linkDescriptor.entities.map((entity) => {
				const placeholder = entity.docRef ? docRefPlaceholders[entity.docRef] : undefined;

				return placeholder
					? { ...entity, docRef: `#{#${placeholder}.${A12InternalConstants.LINK_ENTITY_DOC_REF_SPEC}}` }
					: entity;
			})
		}
	};
}
