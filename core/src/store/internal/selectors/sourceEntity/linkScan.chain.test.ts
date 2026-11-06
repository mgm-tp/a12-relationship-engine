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

import { test, expect, describe } from "vitest";

import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";

import type { DocumentGraph } from "../../state.js";

import { resolveDocRefFromDetachedRepeatChain } from "./linkScan.js";

function detachedRepeat(groupRef: string): FormModel.DetachedRepeat {
	return { groupRef } as FormModel.DetachedRepeat;
}

function loadedDocument(docRef: string): DocumentGraph.Document {
	return { docRef, document: {}, documentModelName: "TestDocumentModel", loadingState: "loaded" };
}

function documentGraphWith(documents: DocumentGraph.Document[]): DocumentGraph {
	const byDocRef: Record<string, DocumentGraph.Document> = {};

	for (const document of documents) {
		byDocRef[document.docRef] = document;
	}

	return { documents: { byDocRef }, links: { byId: {}, linkIdsByDocId: {} }, changelogIndex: 0 };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.sourceEntity.linkScan.resolveDocRefFromDetachedRepeatChain", () => {
	test("single-level chain: returns the docRef when groupRef matches a loaded document", () => {
		const documentGraph = documentGraphWith([loadedDocument("cddDocument/1-groupA")]);

		const result = resolveDocRefFromDetachedRepeatChain([detachedRepeat("groupA")], documentGraph);

		expect(result).toBe("cddDocument/1-groupA");
	});

	test("single-level chain: returns undefined when the matched document is not reachable from root", () => {
		const documentGraph = documentGraphWith([loadedDocument("cddDocument/9-groupX")]);

		const result = resolveDocRefFromDetachedRepeatChain(
			[detachedRepeat("groupX")],
			documentGraph,
			undefined,
			"cddDocument/0"
		);

		expect(result).toBeUndefined();
	});

	test("single-level chain: aborts and returns undefined when the DetachedRepeat has no groupRef", () => {
		const documentGraph = documentGraphWith([loadedDocument("cddDocument/1-groupA")]);

		const result = resolveDocRefFromDetachedRepeatChain([detachedRepeat("")], documentGraph);

		expect(result).toBeUndefined();
	});

	test("multi-level chain: aborts the whole chain when an outer level has no groupRef, even if the inner level would resolve", () => {
		const documentGraph = documentGraphWith([loadedDocument("cddDocument/1-groupInner")]);

		const result = resolveDocRefFromDetachedRepeatChain(
			[detachedRepeat("groupInner"), detachedRepeat("")],
			documentGraph
		);

		expect(result).toBeUndefined();
	});
});
