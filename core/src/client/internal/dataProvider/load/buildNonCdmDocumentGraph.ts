// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { SagaGenerator } from "typed-redux-saga";

import type { DocumentSpec, QueryJsonRpc2Response } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { DocumentGraph } from "../../../../store/index.js";
import { DocumentProcessors } from "../../documentProcessor.js";
import { documentsByRef, buildModelProvider, convertToDocumentGraphLinkList } from "../../toDocumentGraph.js";

/** Assembles a `DocumentGraph` for non-CDM activity from a single `queryDocument` response with embedded links. @internal */
export function* buildNonCdmDocumentGraph(
	rootDocRef: string,
	rootDocument: object,
	rootModelName: string,
	linkResponse: QueryJsonRpc2Response[]
): SagaGenerator<DocumentGraph> {
	const modelProvider = yield* buildModelProvider();

	const allLinks: QueryJsonRpc2Response.Link[] = linkResponse.flatMap(
		(response) => (response.result.links as QueryJsonRpc2Response.Link[] | undefined) ?? []
	);

	const linkedDocSpecs: DocumentSpec[] = allLinks.map((link) => ({
		docRef: link.docRef,
		document: link.document,
		documentModelName: link.documentModelName
	}));

	const byDocRef = documentsByRef(undefined, linkedDocSpecs, modelProvider);

	const rootDocumentModel = modelProvider(rootModelName);

	if (!rootDocumentModel) {
		throw new Error(`Document model '${rootModelName}' not found for non-CDM document graph root.`);
	}

	byDocRef[rootDocRef] = {
		docRef: rootDocRef,
		document: DocumentProcessors.postLoad(rootDocument, rootDocumentModel),
		documentModelName: rootModelName,
		loadingState: "loaded"
	};

	const dgLinks = convertToDocumentGraphLinkList(allLinks);

	const linksById: DocumentGraph.LinksById = dgLinks.reduce((acc, link) => ({ ...acc, [link.linkRef.id]: link }), {});

	const linkIdsByDocId = dgLinks.reduce<DocumentGraph.Links["linkIdsByDocId"]>((acc, link) => {
		const docRef1 = link.linkRef.linkDescriptor.entities[0].docRef;
		const docRef2 = link.linkRef.linkDescriptor.entities[1].docRef;

		if (!docRef1 || !docRef2) {
			throw new Error("Expected docRef for both entities of non-CDM link.");
		}

		return {
			...acc,
			[docRef1]: (acc[docRef1] ?? []).concat(link.linkRef.id),
			[docRef2]: (acc[docRef2] ?? []).concat(link.linkRef.id)
		};
	}, {});

	return {
		documents: { byDocRef },
		links: { byId: linksById, linkIdsByDocId },
		changelogIndex: 0
	};
}
