// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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

		test("Strategy 3 unreachable fallback (A12RE-332 regression): an unrelated, already-persisted PostAddress link elsewhere in the graph is not misattributed to a brand-new, not-yet-linked entity → falls back to fallbackDocRef", () => {
			const newCoInsurerRoot = "LegalEntity-document_NEW_2";
			const documentGraph = documentGraphWith([], {
				"ae429760-persisted-policyHolder-link": linkFixture("ae429760-persisted-policyHolder-link", RELATIONSHIP, [
					{ role: SOURCE_ROLE, docRef: "LegalEntity-document/f3e25a56-real-policy-holder" },
					{ role: "targetRole", docRef: "Address-document/b12f6876-munich" }
				])
			});

			const result = resolveSourceDocRefForHolder(
				holder("uiModelCoInsurerPostAddress"),
				documentGraph,
				EMPTY_FM_INDEX,
				undefined,
				"fallback-doc",
				newCoInsurerRoot
			);

			expect(result).toBe("fallback-doc");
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
