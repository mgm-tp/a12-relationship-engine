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
const OUTER_GROUP_REF = "OuterGroup";
const INNER_GROUP_REF = "InnerGroup";

const UI_CONFIGURATION: RelationshipUiModel.Content = {
	relationshipName: RELATIONSHIP,
	targetRole: "targetRole",
	component: { componentType: "DualPaneSelection" }
};
const LOADED_STATE = { dirty: false, loadingState: "loaded", savingState: "not_saved" } as const;

function holder(uiModelId: string): RelationshipEngineDataHolder.AvailableItemsDataHolder {
	return {
		descriptor: { type: "available", feature: "relationship", instanceId: "instance-1" },
		slices: {
			id: serializeInstanceId(uiModelId, "component"),
			uiConfiguration: UI_CONFIGURATION,
			sourceEntity: { docRef: null, role: SOURCE_ROLE },
			formModelPath: null
		},
		...LOADED_STATE
	};
}

function nestedRepeatFmIndex(uiModelId: string): FormModelIndex {
	const outerRepeat = {
		id: "outerRepeat",
		type: "DetachedRepeat",
		groupRef: OUTER_GROUP_REF
	} as FormModel.DetachedRepeat;
	const innerRepeat = {
		id: "innerRepeat",
		type: "DetachedRepeat",
		groupRef: INNER_GROUP_REF
	} as FormModel.DetachedRepeat;
	const targetElementId = "targetElement";

	return {
		byId: {
			[targetElementId]: { id: targetElementId, type: "CustomScreenElement" } as FormModel.ScreenElement,
			outerRepeat,
			innerRepeat
		},
		ancestorDetachedRepeatById: { [targetElementId]: innerRepeat, innerRepeat: outerRepeat },
		elementIdByUiModelId: { [uiModelId]: targetElementId },
		pathById: {}
	};
}

function loadedDocument(docRef: string): DocumentGraph.Document {
	return { docRef, document: {}, documentModelName: "TestDocumentModel", loadingState: "loaded" };
}

function link(id: string, from: string, to: string): DocumentGraph.Link {
	return {
		linkRef: {
			id,
			linkDescriptor: {
				relationshipModel: "Parenting",
				entities: [
					{ role: "from", docRef: from },
					{ role: "to", docRef: to }
				]
			}
		}
	};
}

function nestedRepeatDocumentGraph(): DocumentGraph {
	const outerDocRefs = ["cddDocument/1-OuterGroup", "cddDocument/2-OuterGroup", "cddDocument/3-OuterGroup"];
	const innerDocRefs = ["cddDocument/1-InnerGroup-A", "cddDocument/2-InnerGroup-B", "cddDocument/3-InnerGroup-C"];

	const byDocRef: Record<string, DocumentGraph.Document> = {};

	for (const docRef of [...outerDocRefs, ...innerDocRefs]) {
		byDocRef[docRef] = loadedDocument(docRef);
	}

	const byId: DocumentGraph.LinksById = {};
	const linkIdsByDocId: { [docId: string]: string[] | undefined } = {};

	function addLink(id: string, from: string, to: string): void {
		byId[id] = link(id, from, to);
		linkIdsByDocId[from] = [...(linkIdsByDocId[from] ?? []), id];
	}

	outerDocRefs.forEach((outerDocRef, index) => addLink(`root-outer-${index}`, ROOT_DOC_REF, outerDocRef));
	outerDocRefs.forEach((outerDocRef, index) => addLink(`outer-inner-${index}`, outerDocRef, innerDocRefs[index]));

	return { documents: { byDocRef }, links: { byId, linkIdsByDocId }, changelogIndex: 0 };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.sourceEntity.resolvedDocRef.strategies.nestedRepeat", () => {
	describe("resolveSourceDocRefForHolder (Strategy 1 chain-aware)", () => {
		// These scenarios pass the row's own outer docRef as fallbackDocRef, i.e. the outer anchor is
		// already resolved by the caller — true multi-row identity disambiguation is a non-goal here.
		test("2-level nested repeat, 3+ siblings per level: resolves the row-2 branch's own inner docRef", () => {
			const documentGraph = nestedRepeatDocumentGraph();
			const fmIndex = nestedRepeatFmIndex("uiModelRow2");

			const result = resolveSourceDocRefForHolder(
				holder("uiModelRow2"),
				documentGraph,
				fmIndex,
				undefined,
				"cddDocument/2-OuterGroup",
				ROOT_DOC_REF
			);

			expect(result).toBe("cddDocument/2-InnerGroup-B");
		});

		test("2-level nested repeat, different row anchor: resolves the row-3 branch's own inner docRef", () => {
			const documentGraph = nestedRepeatDocumentGraph();
			const fmIndex = nestedRepeatFmIndex("uiModelRow3");

			const result = resolveSourceDocRefForHolder(
				holder("uiModelRow3"),
				documentGraph,
				fmIndex,
				undefined,
				"cddDocument/3-OuterGroup",
				ROOT_DOC_REF
			);

			expect(result).toBe("cddDocument/3-InnerGroup-C");
		});

		test("2-level nested repeat, unresolvable outer ambiguity: all 3 strategies fail and the resolver returns fallbackDocRef, not undefined", () => {
			const documentGraph = nestedRepeatDocumentGraph();
			const fmIndex = nestedRepeatFmIndex("uiModelRow2");
			const fallbackDocRef = "cddDocument/0-priorSource";

			const result = resolveSourceDocRefForHolder(
				holder("uiModelRow2"),
				documentGraph,
				fmIndex,
				undefined,
				fallbackDocRef,
				ROOT_DOC_REF
			);

			expect(result).toBe(fallbackDocRef);
		});
	});
});
