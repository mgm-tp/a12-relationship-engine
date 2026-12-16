// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { DocumentGraph } from "../../state.js";

import { resolveDocRefFromCdmHierarchy } from "./cdmHierarchy.js";

const ROOT_DOC_REF = "cddDocument/0";
const RELATIONSHIP = "PostAddress";
const SOURCE_ROLE = "sourceRole";
const TARGET_ROLE = "targetRole";

function relationshipGroup(
	id: string,
	relationship: string,
	targetRole: string,
	elements: DocumentModel.Element[] = []
): DocumentModel.Group {
	return {
		id,
		name: id,
		type: "Group",
		repeatability: 1,
		elements,
		annotations: [
			{ name: "cdm.relationship", value: relationship },
			{ name: "cdm.sourceRole", value: SOURCE_ROLE },
			{ name: "cdm.targetRole", value: targetRole },
			{ name: "cdm.targetDocumentModel", value: `${id}Model` }
		]
	};
}

function plainGroup(id: string, elements: DocumentModel.Element[] = []): DocumentModel.Group {
	return { id, name: id, type: "Group", repeatability: 1, elements };
}

function targetAddressGroup(): DocumentModel.Group {
	return relationshipGroup(RELATIONSHIP, RELATIONSHIP, TARGET_ROLE);
}

function fakeDocumentModel(modelRoot: DocumentModel.Group): DocumentModel {
	return {
		header: { id: "TestDocumentModel", modelType: "document", modelVersion: "1" },
		content: { modelInfo: {}, modelConfig: { timeZone: "UTC" }, documentUniquenessCriteria: [], modelRoot }
	};
}

function linkedDocumentGraph(links: { id: string; from: string; to: string; relationship: string; role: string }[]) {
	const byId: DocumentGraph.LinksById = {};
	const linkIdsByDocId: { [docId: string]: string[] | undefined } = {};

	for (const { id, from, to, relationship, role } of links) {
		byId[id] = {
			linkRef: {
				id,
				linkDescriptor: {
					relationshipModel: relationship,
					entities: [
						{ role: SOURCE_ROLE, docRef: from },
						{ role, docRef: to }
					]
				}
			}
		};
		linkIdsByDocId[from] = [...(linkIdsByDocId[from] ?? []), id];
	}

	return { documents: { byDocRef: {} }, links: { byId, linkIdsByDocId }, changelogIndex: 0 } satisfies DocumentGraph;
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.sourceEntity.cdmHierarchy.internals", () => {
	describe("selectAncestorChain (through resolveDocRefFromCdmHierarchy)", () => {
		test("ancestorGroupRef matches a chain's groupId → returns that chain", () => {
			const modelRoot = plainGroup("Root", [
				relationshipGroup("PolicyHolder", "PolicyHolderRelationship", "policyHolderRole", [targetAddressGroup()]),
				relationshipGroup("CoInsurer", "CoInsurerRelationship", "coInsurerRole", [targetAddressGroup()])
			]);
			const documentModel = fakeDocumentModel(modelRoot);
			const documentGraph = linkedDocumentGraph([
				{
					id: "link1",
					from: ROOT_DOC_REF,
					to: "coInsurerDoc",
					relationship: "CoInsurerRelationship",
					role: "coInsurerRole"
				}
			]);

			const result = resolveDocRefFromCdmHierarchy(
				documentGraph,
				documentModel,
				RELATIONSHIP,
				SOURCE_ROLE,
				ROOT_DOC_REF,
				["CoInsurer"]
			);

			expect(result).toBe("coInsurerDoc");
		});

		test("ancestorGroupRef doesn't match any chain and no chain is non-empty → returns undefined", () => {
			const modelRoot = plainGroup("Root", [targetAddressGroup()]);
			const documentModel = fakeDocumentModel(modelRoot);
			const documentGraph = linkedDocumentGraph([]);

			const result = resolveDocRefFromCdmHierarchy(
				documentGraph,
				documentModel,
				RELATIONSHIP,
				SOURCE_ROLE,
				ROOT_DOC_REF,
				["NonExistentGroup"]
			);

			expect(result).toBeUndefined();
		});

		test("no ancestorGroupRef, multiple chains → returns first non-empty", () => {
			const modelRoot = plainGroup("Root", [
				relationshipGroup("PolicyHolder", "PolicyHolderRelationship", "policyHolderRole", [targetAddressGroup()]),
				relationshipGroup("CoInsurer", "CoInsurerRelationship", "coInsurerRole", [targetAddressGroup()])
			]);
			const documentModel = fakeDocumentModel(modelRoot);
			const documentGraph = linkedDocumentGraph([
				{
					id: "link1",
					from: ROOT_DOC_REF,
					to: "policyHolderDoc",
					relationship: "PolicyHolderRelationship",
					role: "policyHolderRole"
				}
			]);

			const result = resolveDocRefFromCdmHierarchy(
				documentGraph,
				documentModel,
				RELATIONSHIP,
				SOURCE_ROLE,
				ROOT_DOC_REF
			);

			expect(result).toBe("policyHolderDoc");
		});

		test("no ancestorGroupRef, all chains empty → returns undefined", () => {
			const modelRoot = plainGroup("Root", [targetAddressGroup()]);
			const documentModel = fakeDocumentModel(modelRoot);
			const documentGraph = linkedDocumentGraph([]);

			const result = resolveDocRefFromCdmHierarchy(
				documentGraph,
				documentModel,
				RELATIONSHIP,
				SOURCE_ROLE,
				ROOT_DOC_REF
			);

			expect(result).toBeUndefined();
		});
	});
});
