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

import type { RelationshipUiModel } from "../../../../models/index.js";
import type { RelationshipEngineDataHolder } from "../../dataHolder.js";
import type { DocumentGraph } from "../../state.js";
import type { FormModelIndex } from "../../utils/formModelLookup.js";
import { serializeInstanceId } from "../../utils/instanceId.js";

import { resolveSourceDocRefForHolder } from "./resolvedDocRef.js";

const RELATIONSHIP = "PostAddress";
const SOURCE_ROLE = "sourceRole";
const ROOT_DOC_REF = "cddDocument/0";
const EMPTY_FM_INDEX: FormModelIndex = {
	byId: {},
	ancestorDetachedRepeatById: {},
	elementIdByUiModelId: {},
	pathById: {}
};

function uiConfigurationOf(relationshipName: string): RelationshipUiModel.Content {
	return { relationshipName, targetRole: "targetRole", component: { componentType: "DualPaneSelection" } };
}

function holder(uiModelId: string): RelationshipEngineDataHolder.AvailableItemsDataHolder {
	return {
		descriptor: { type: "available", feature: "relationship", instanceId: "instance-1" },
		slices: {
			id: serializeInstanceId(uiModelId, "component"),
			uiConfiguration: uiConfigurationOf(RELATIONSHIP),
			sourceEntity: { docRef: null, role: SOURCE_ROLE },
			formModelPath: null
		},
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	};
}

function fmIndexWithDetachedRepeat(uiModelId: string, groupRef: string): FormModelIndex {
	const elementId = "detached-1";
	const detachedRepeat = { id: elementId, type: "DetachedRepeat", groupRef } as FormModel.DetachedRepeat;

	return {
		byId: { [elementId]: detachedRepeat },
		ancestorDetachedRepeatById: {},
		elementIdByUiModelId: { [uiModelId]: elementId },
		pathById: {}
	};
}

function loadedDocument(docRef: string): DocumentGraph.Document {
	return { docRef, document: {}, documentModelName: "TestDocumentModel", loadingState: "loaded" };
}

function documentGraphWith(
	documents: DocumentGraph.Document[] = [],
	links: Record<string, DocumentGraph.Link> = {}
): DocumentGraph {
	const byDocRef: Record<string, DocumentGraph.Document> = {};

	for (const document of documents) {
		byDocRef[document.docRef] = document;
	}

	return { documents: { byDocRef }, links: { byId: links, linkIdsByDocId: {} }, changelogIndex: 0 };
}

function linkFixture(
	id: string,
	relationshipModel: string,
	entities: { role: string; docRef: string }[]
): DocumentGraph.Link {
	return { linkRef: { id, linkDescriptor: { relationshipModel, entities } } };
}

/**
 * Covers `resolveSourceDocRefForHolder`'s Strategy 1, Strategy 3, and no-match scenarios; the Strategy 2
 * scenarios live in the `resolvedDocRef.strategies.test.ts` companion.
 */
describe("com.mgmtp.a12.relationshipengine-core.store.selectors.sourceEntity.resolvedDocRef", () => {
	describe("resolveSourceDocRefForHolder", () => {
		test("Strategy 1 only: groupRef matches a loaded document reachable from root", () => {
			const fmIndex = fmIndexWithDetachedRepeat("uiModelA", "groupA");
			const documentGraph = documentGraphWith([loadedDocument("cddDocument/1-groupA")]);

			const result = resolveSourceDocRefForHolder(
				holder("uiModelA"),
				documentGraph,
				fmIndex,
				undefined,
				undefined,
				undefined
			);

			expect(result).toBe("cddDocument/1-groupA");
		});

		test("Strategy 1 reachability: groupRef matches a document NOT reachable from root → falls through to fallback", () => {
			const fmIndex = fmIndexWithDetachedRepeat("uiModelA", "groupX");
			const documentGraph = documentGraphWith([loadedDocument("cddDocument/9-groupX")]);

			const result = resolveSourceDocRefForHolder(
				holder("uiModelA"),
				documentGraph,
				fmIndex,
				undefined,
				"fallback",
				ROOT_DOC_REF
			);

			expect(result).toBe("fallback");
		});

		test("Strategy 3 fallback: no DetachedRepeat, no CDM model → returns first matching link docRef", () => {
			const documentGraph = documentGraphWith([], {
				"link-1": linkFixture("link-1", RELATIONSHIP, [
					{ role: SOURCE_ROLE, docRef: "doc-a" },
					{ role: "targetRole", docRef: "doc-b" }
				])
			});

			const result = resolveSourceDocRefForHolder(
				holder("uiModelD"),
				documentGraph,
				EMPTY_FM_INDEX,
				undefined,
				undefined,
				undefined
			);

			expect(result).toBe("doc-a");
		});

		test("no match: no strategy succeeds → returns fallbackDocRef", () => {
			const documentGraph = documentGraphWith([]);

			const result = resolveSourceDocRefForHolder(
				holder("uiModelE"),
				documentGraph,
				EMPTY_FM_INDEX,
				undefined,
				"fallback-x",
				undefined
			);

			expect(result).toBe("fallback-x");
		});
	});
});
