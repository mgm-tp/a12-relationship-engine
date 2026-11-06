/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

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
