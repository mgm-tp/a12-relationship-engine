// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: DocumentSelectors.docRef — model traversal + link-resolution (drafting-doc branch: docRef.test.ts).

import { test, expect, describe } from "vitest";

import type { RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";
import type { EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { DocumentGraph } from "../../state.js";

import { docRef } from "./index.js";

const ACTIVITY_ID = "test-activity";
const DOC_MODEL_NAME = "RootDocModel";
const FORM_MODEL_NAME = "RootFormModel";
const REL_NAME = "AddressRel";
const SOURCE_ROLE = "sourceRole";
const TARGET_ROLE = "targetRole";
const TARGET_DOC_MODEL_NAME = "TargetDocModel";
const LINK_DOC_MODEL_NAME = "LinkDocModel";
const TARGET_DOC_REF = "target-doc-1";
const LINK_DOC_REF = "linkdoc-1";
const ROOT_DOC_REF = DocumentGraph.ROOT_DOC_REF;

function path(...segments: [string, number][]): EntityInstancePath {
	return segments.map(([elementName, index]) => ({ elementName, index }));
}

function element(name: string, overrides: Partial<DocumentModel.Group> = {}): DocumentModel.Group {
	return { id: name, name, type: "Group", repeatability: 1, elements: [], ...overrides } as DocumentModel.Group;
}

function field(name: string, overrides: Partial<DocumentModel.Field> = {}): DocumentModel.Field {
	return { id: name, name, type: "Field", fieldType: { type: "StringType" }, ...overrides } as DocumentModel.Field;
}

const linkField = field("linkField");
const cdmField = field("cdmField");
const targetGroup = element("target", { elements: [field("street")] });
const linkDocGroup = element("relationship", { elements: [linkField] });
const relGroup = element(REL_NAME, {
	elements: [targetGroup, linkDocGroup, cdmField],
	annotations: [
		{ name: "cdm.relationship", value: REL_NAME },
		{ name: "cdm.targetDocumentModel", value: TARGET_DOC_MODEL_NAME },
		{ name: "cdm.sourceRole", value: SOURCE_ROLE },
		{ name: "cdm.targetRole", value: TARGET_ROLE }
	]
});
const rootGroup = element("RootGroup", { elements: [relGroup] });
const modelRoot = element("__root__", { elements: [rootGroup] });
const relationshipModel: RelationshipModel = {
	header: { id: REL_NAME, modelType: "relationship", modelVersion: "1.0" },
	content: { linkDocumentModel: LINK_DOC_MODEL_NAME, duplicatesAllowed: false, entityCharacteristics: [] }
};
const scene = {
	name: "scene",
	matchConditions: [],
	sceneChange: { onEnter: [{ type: "VIEW_ADD", models: [{ name: FORM_MODEL_NAME, modelType: "form" }] }] }
};
const applicationModelWithScene = {
	content: { modules: [{ name: "mod", flows: [{ name: "flow", scenes: [scene] }] }] }
};
const formModelWithDocRef = {
	header: {
		id: FORM_MODEL_NAME,
		modelType: "form",
		modelReferences: [{ modelType: "document", reference: DOC_MODEL_NAME }]
	},
	content: {
		subHeaderBox: undefined,
		footerBox: undefined,
		screens: [],
		fieldConfiguration: {},
		groupConfiguration: {},
		defaults: {}
	}
};
const rootDocumentModelWithGeneratedCode = {
	header: { id: DOC_MODEL_NAME, modelType: "document" },
	content: { modelRoot, modelInfo: {}, modelConfig: { timeZone: "UTC" }, documentUniquenessCriteria: [] },
	generatedCodeAccessor: {}
};

function documentGraphWithLink(): DocumentGraph {
	return {
		documents: {
			byDocRef: {
				[ROOT_DOC_REF]: {
					docRef: ROOT_DOC_REF,
					document: {},
					documentModelName: DOC_MODEL_NAME,
					loadingState: "loaded"
				}
			}
		},
		links: {
			byId: {
				"link-1": {
					linkRef: {
						id: "link-1",
						linkDescriptor: {
							relationshipModel: REL_NAME,
							entities: [
								{ role: SOURCE_ROLE, docRef: ROOT_DOC_REF },
								{ role: TARGET_ROLE, docRef: TARGET_DOC_REF }
							]
						}
					},
					linkDocRef: LINK_DOC_REF
				}
			},
			linkIdsByDocId: { [ROOT_DOC_REF]: ["link-1"] }
		},
		changelogIndex: 0
	};
}

function draftingRowDataHolder(): object {
	return {
		descriptor: { type: "selected", feature: "relationship", instanceId: "instance-1" },
		slices: {
			activeDetachedRepeatRow: {
				rowInstancePath: path(["RootGroup", 1], [REL_NAME, 2]),
				docRef: "drafting/1",
				documentModelName: TARGET_DOC_MODEL_NAME
			}
		}
	};
}

function stateWith(documentGraph: DocumentGraph, ...dataHolders: object[]): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				descriptor: { type: "selected", feature: "relationship", instance: ROOT_DOC_REF },
				dataHolders: [
					{ descriptor: { type: "document_graph", feature: "relationship" }, data: documentGraph },
					...dataHolders
				]
			}
		},
		models: {
			applicationModel: applicationModelWithScene,
			modelGraph: { documentModels: [], composeDocumentModels: [], relationshipModels: [relationshipModel] },
			models: { [FORM_MODEL_NAME]: formModelWithDocRef, [DOC_MODEL_NAME]: rootDocumentModelWithGeneratedCode }
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.document.docRef.boundaries", () => {
	test("resolves through a relationship boundary and its nested link-document group", () => {
		const entityInstancePath = path(["RootGroup", 1], [REL_NAME, 1], ["relationship", 1], ["linkField", 1]);

		const result = docRef(ACTIVITY_ID, entityInstancePath)(stateWith(documentGraphWithLink()));

		expect(result).toEqual({
			docRef: LINK_DOC_REF,
			documentModelName: LINK_DOC_MODEL_NAME,
			targetInstancePath: "/linkField[1]"
		});
	});

	test("resets to the root document when a CDM-native field boundary follows a relationship boundary", () => {
		const entityInstancePath = path(["RootGroup", 1], [REL_NAME, 1], ["cdmField", 1]);

		const result = docRef(ACTIVITY_ID, entityInstancePath)(stateWith(documentGraphWithLink()));

		expect(result).toEqual({
			docRef: ROOT_DOC_REF,
			documentModelName: DOC_MODEL_NAME,
			targetInstancePath: "/RootGroup[1]/AddressRel[1]/cdmField[1]"
		});
	});

	test("keeps a CDM-native field of an active detached-repeat row in the root document", () => {
		const entityInstancePath = path(["RootGroup", 1], [REL_NAME, 2], ["cdmField", 1]);

		const result = docRef(ACTIVITY_ID, entityInstancePath)(stateWith(documentGraphWithLink(), draftingRowDataHolder()));

		expect(result).toEqual({
			docRef: ROOT_DOC_REF,
			documentModelName: DOC_MODEL_NAME,
			targetInstancePath: "/RootGroup[1]/AddressRel[2]/cdmField[1]"
		});
	});

	test("resolves a target-document field of an active detached-repeat row to the drafting document", () => {
		const entityInstancePath = path(["RootGroup", 1], [REL_NAME, 2], ["target", 1], ["street", 1]);

		const result = docRef(ACTIVITY_ID, entityInstancePath)(stateWith(documentGraphWithLink(), draftingRowDataHolder()));

		expect(result).toEqual({
			docRef: "drafting/1",
			documentModelName: TARGET_DOC_MODEL_NAME,
			targetInstancePath: "/target[1]/street[1]"
		});
	});

	test("returns undefined when the path references an element that doesn't exist in the CDM model", () => {
		const entityInstancePath = path(["NoSuchGroup", 1]);

		const result = docRef(ACTIVITY_ID, entityInstancePath)(stateWith(documentGraphWithLink()));

		expect(result).toBeUndefined();
	});
});
