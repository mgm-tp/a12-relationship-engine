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

function policyHolderModelRoot(): DocumentModel.Group {
	return plainGroup("Root", [
		relationshipGroup("PolicyHolder", "PolicyHolderRelationship", "policyHolderRole", [targetAddressGroup()])
	]);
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

function resolveAgainstPolicyHolder(documentGraph: DocumentGraph): string | undefined {
	return resolveDocRefFromCdmHierarchy(
		documentGraph,
		fakeDocumentModel(policyHolderModelRoot()),
		RELATIONSHIP,
		SOURCE_ROLE,
		ROOT_DOC_REF
	);
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.sourceEntity.cdmHierarchy.internals.linkResolution", () => {
	describe("resolveEntityDocRefFromLink (through resolveDocRefFromCdmHierarchy)", () => {
		test("link exists with matching relationship and sourceDocRef → returns targetRole docRef", () => {
			const documentGraph = linkedDocumentGraph([
				{
					id: "link1",
					from: ROOT_DOC_REF,
					to: "policyHolderDoc",
					relationship: "PolicyHolderRelationship",
					role: "policyHolderRole"
				}
			]);

			expect(resolveAgainstPolicyHolder(documentGraph)).toBe("policyHolderDoc");
		});

		test("multiple links at the step, only one matches the relationship → returns the matching one", () => {
			const documentGraph = linkedDocumentGraph([
				{
					id: "link-other",
					from: ROOT_DOC_REF,
					to: "unrelatedDoc",
					relationship: "OtherRelationship",
					role: "otherRole"
				},
				{
					id: "link1",
					from: ROOT_DOC_REF,
					to: "policyHolderDoc",
					relationship: "PolicyHolderRelationship",
					role: "policyHolderRole"
				}
			]);

			expect(resolveAgainstPolicyHolder(documentGraph)).toBe("policyHolderDoc");
		});

		test("link matches relationship but sourceDocRef is not among its entities → skips, chain breaks", () => {
			const documentGraph: DocumentGraph = {
				documents: { byDocRef: {} },
				links: {
					byId: {
						link1: {
							linkRef: {
								id: "link1",
								linkDescriptor: {
									relationshipModel: "PolicyHolderRelationship",
									entities: [{ role: "someOtherRole", docRef: "someOtherDoc" }]
								}
							}
						}
					},
					linkIdsByDocId: { [ROOT_DOC_REF]: ["link1"] }
				},
				changelogIndex: 0
			};

			expect(resolveAgainstPolicyHolder(documentGraph)).toBeUndefined();
		});

		test("no links registered for sourceDocRef → returns undefined", () => {
			expect(resolveAgainstPolicyHolder(linkedDocumentGraph([]))).toBeUndefined();
		});
	});
});
