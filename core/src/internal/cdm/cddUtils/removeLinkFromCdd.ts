// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";
import {
	type DocumentModel,
	type EntityInstancePath,
	type FieldInstanceValue
} from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/index.js";
import { type GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { type DeepReadonly, type DocumentGraph } from "../../documentGraph/core/index.js";
import { removeLink } from "../../documentGraph/core/reducers.js";

import { CDD_DOC_REF, getCddDoc, LINK_ID } from "../cdmCommons/cddTechnical.js";
import { DOCUMENT_SERVICE } from "../cdmCommons/documentService.js";

import { type CdmData } from "./cdmData.js";
import { DocumentQuery } from "./documentQuery.js";
import { updateCdd } from "./updateCdd.js";

/** @internal */
export function removeLinkFromCdd(data: CdmData, linkRef: DeepReadonly<Relationship.LinkRef>): CdmData {
	const dataWithLinkRemovedAndUpdatedChangelog: CdmData = {
		...data,
		...removeLink(data, linkRef as Relationship.LinkRef)
	};

	const { cddState, documentGraph } = dataWithLinkRemovedAndUpdatedChangelog;
	const updatedDocumentGraph = removeLinkElementFromCddDocument(cddState, linkRef, documentGraph);

	return updateCdd(data, {
		...dataWithLinkRemovedAndUpdatedChangelog,
		documentGraph: updatedDocumentGraph
	});
}

function removeLinkElementFromCddDocument(
	cddState: CdmData["cddState"],
	linkRef: DeepReadonly<Relationship.LinkRef>,
	documentGraph: DeepReadonly<DocumentGraph>
): DeepReadonly<DocumentGraph> {
	const rootGroup = cddState.cdm.content.modelRoot;
	const cachedCdd = cddState.cachedCdd?.cdd;
	const cdm = cddState.cdm;
	if (!cachedCdd || !rootGroup || !cdm) {
		return documentGraph;
	}

	const cddDocument = getCddDoc(documentGraph);
	let removedPath;
	function visitor(visit: {
		path: EntityInstancePath;
		element?: GroupInstance | FieldInstanceValue;
		modelElement: DocumentModel.Element;
	}): void {
		const { path } = visit;

		if (!cachedCdd) {
			return;
		}
		const value = DOCUMENT_SERVICE.getAssignedObject(cachedCdd, path);
		if (isValidLinkElement(value, linkRef.id)) {
			removedPath = path;
		}
	}
	DocumentQuery.walk(cachedCdd as unknown as GroupInstance, rootGroup, visitor);
	if (!removedPath) {
		return documentGraph;
	}
	const pureValue = DOCUMENT_SERVICE.getAssignedObject(cddDocument, removedPath);
	if (!pureValue) {
		return documentGraph;
	}

	const updatedCdd = DOCUMENT_SERVICE.updateEntityInstance(cddDocument, removedPath, undefined, cdm);

	const byDocRef = { ...documentGraph.documents.byDocRef };
	const updatedByDocRef = {
		...byDocRef,
		[CDD_DOC_REF]: {
			...byDocRef[CDD_DOC_REF],
			document: updatedCdd
		}
	};

	return {
		...documentGraph,
		documents: {
			byDocRef: updatedByDocRef
		}
	};
}

function isValidLinkElement(value: unknown, linkId: string): value is { [LINK_ID]: string } {
	return !!value && typeof value === "object" && LINK_ID in value && value?.[LINK_ID] === linkId;
}
